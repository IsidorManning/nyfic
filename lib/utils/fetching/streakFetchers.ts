import { parseSupabaseTimestamp } from '../sessionUtils';
import { fetchStudySessions } from './sessionFetchers';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { getUserPlan } from '@/lib/utils/subscriptionUtils';

const supabase = createBrowserSupabase();

interface SessionWithStartTime {
  start_time: string | null;
  [key: string]: unknown;
}

type FreezeUsageCounts = {
  weekend: number;
  weekday: number;
};

type FreezeSummary = {
  plan: string | null;
  allowances: FreezeUsageCounts;
  usageThisWeek: FreezeUsageCounts & { total: number };
  remainingThisWeek: FreezeUsageCounts & { total: number };
  totalUsage: FreezeUsageCounts & { total: number };
  lastEvaluatedWeek: string;
};

const toValidDate = (value: unknown): Date | null => {
  const parsed = parseSupabaseTimestamp(value as string | null | undefined) as Date | null;
  if (!parsed) return null;

  const time = parsed.getTime();
  if (Number.isNaN(time)) return null;

  return new Date(time);
};

const toDateKey = (date: Date) => date.toISOString().slice(0, 10);

const startOfDay = (date: Date) => new Date(toDateKey(date));

const createUsageCounts = (): FreezeUsageCounts => ({ weekend: 0, weekday: 0 });

const getWeekKey = (date: Date) => toDateKey(startOfDay(date));

const computeTotals = (usageMap: Map<string, FreezeUsageCounts>): FreezeUsageCounts => {
  const totals = createUsageCounts();
  usageMap.forEach((counts) => {
    totals.weekend += counts.weekend;
    totals.weekday += counts.weekday;
  });
  return totals;
};

const hasStartTime = (session: SessionWithStartTime | unknown): session is SessionWithStartTime & {
  start_time: string;
} => {
  if (!session || typeof session !== 'object') return false;
  const candidate = session as SessionWithStartTime;
  return typeof candidate.start_time === 'string' && candidate.start_time.length > 0;
};

export const processStreakData = async (userId: string, client = supabase) => {
  // Determine plan once to enable Pro-only freeze logic
  const plan = await getUserPlan(userId, client);
  const isPro = plan === 'pro';

  const rawSessions = await fetchStudySessions(
    userId,
    { columns: 'start_time' },
    client
  );

  const data: (SessionWithStartTime & { start_time: string })[] = Array.isArray(rawSessions)
    ? (rawSessions as unknown[]).filter(hasStartTime)
    : [];

  const startDates = data
    .map((session) => toValidDate(session.start_time))
    .filter((date): date is Date => date !== null)
    .sort((a, b) => a.getTime() - b.getTime());

  const dates = new Set(startDates.map(toDateKey));

  const today = startOfDay(new Date());
  const todayStr = toDateKey(today);
  const firstStartDate = startDates[0];
  const earliest = firstStartDate
    ? startOfDay(firstStartDate)
    : startOfDay(new Date(today.getFullYear(), today.getMonth() - 1, 1));
  const streakHistory: any[] = [];
  let currentStreak = 0;
  let longestStreak = 0;
  let totalStreakDays = 0;
  let streakCount = 0;

  const allowances: FreezeUsageCounts = isPro
    ? { weekend: 2, weekday: 1 }
    : { weekend: 1, weekday: 0 };

  const freezeUsageByWeek = new Map<string, FreezeUsageCounts>();

  const ensureWeekUsage = (weekKey: string) => {
    if (!freezeUsageByWeek.has(weekKey)) {
      freezeUsageByWeek.set(weekKey, createUsageCounts());
    }
    return freezeUsageByWeek.get(weekKey)!;
  };

  // Helpers for freeze logic
  const isWeekend = (date: Date) => {
    const day = date.getDay();
    return day === 0 || day === 6; // Sunday=0, Saturday=6
  };

  // Week start = Monday for counting a single weekday skip per week
  const weekStartMonday = (date: Date) => {
    const d = new Date(date);
    const day = d.getDay();
    // convert Sunday(0) -> 6, Monday(1) -> 0, ... Saturday(6) -> 5
    const offsetToMonday = (day + 6) % 7;
    d.setDate(d.getDate() - offsetToMonday);
    return startOfDay(d);
  };

  let currentWeekKey = '';

  for (let d = new Date(earliest); d <= today; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().slice(0, 10);
    const studied = dates.has(dateStr);

    // Reset weekly weekday-skip allowance on week boundary (Monday-based)
    const weekKey = toDateKey(weekStartMonday(d));
    if (weekKey !== currentWeekKey) {
      currentWeekKey = weekKey;
    }

    const weekUsage = ensureWeekUsage(weekKey);

    let frozen = false;
    let freezeType: 'weekend' | 'weekday' | null = null;
    if (studied) {
      currentStreak++;
      totalStreakDays++;
    } else {
      if (dateStr !== todayStr) {
        if (isWeekend(d)) {
          if (weekUsage.weekend < allowances.weekend) {
            weekUsage.weekend += 1;
            frozen = true;
            freezeType = 'weekend';
          }
        } else if (weekUsage.weekday < allowances.weekday) {
          weekUsage.weekday += 1;
          frozen = true;
          freezeType = 'weekday';
        }

        if (!frozen) {
          if (currentStreak > 0) {
            longestStreak = Math.max(longestStreak, currentStreak);
            streakCount++;
          }
          currentStreak = 0;
        }
      }
    }

    streakHistory.push({
      date: dateStr,
      currentStreak,
      longestStreak,
      totalStreakDays,
      // Non-breaking addition; consumers can ignore
      studied,
      frozen,
      freezeType,
      weekUsage: { ...weekUsage },
      allowances,
      plan,
    });
  }

  if (currentStreak > 0) {
    longestStreak = Math.max(longestStreak, currentStreak);
    streakCount++;
  }

  const averageStreakLength = streakCount > 0 ? totalStreakDays / streakCount : 0;

  const currentWeekUsage = ensureWeekUsage(toDateKey(weekStartMonday(today)));
  const totalUsage = computeTotals(freezeUsageByWeek);

  const freezeSummary: FreezeSummary = {
    plan,
    allowances,
    usageThisWeek: {
      ...currentWeekUsage,
      total: currentWeekUsage.weekend + currentWeekUsage.weekday,
    },
    remainingThisWeek: {
      weekend: Math.max(allowances.weekend - currentWeekUsage.weekend, 0),
      weekday: Math.max(allowances.weekday - currentWeekUsage.weekday, 0),
      total: Math.max(
        allowances.weekend + allowances.weekday - (currentWeekUsage.weekend + currentWeekUsage.weekday),
        0
      ),
    },
    totalUsage: {
      ...totalUsage,
      total: totalUsage.weekend + totalUsage.weekday,
    },
    lastEvaluatedWeek: getWeekKey(weekStartMonday(today)),
  };

  return {
    currentStreak,
    longestStreak,
    totalStreakDays,
    streakHistory,
    averageStreakLength,
    freezeSummary,
  };
};

export const fetchStreakData = async (userId: string, client = supabase) => {
  if (!userId) return null;
  try {
    return await processStreakData(userId, client);
  } catch (error) {
    console.error('Error fetching streak data:', error);
    return null;
  }
};
