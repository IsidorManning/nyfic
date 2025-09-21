import { parseSupabaseTimestamp } from '../sessionUtils';
import { fetchStudySessions } from './sessionFetchers';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

interface SessionWithStartTime {
  start_time: string | null;
  [key: string]: unknown;
}

const toValidDate = (value: unknown): Date | null => {
  const parsed = parseSupabaseTimestamp(value as string | null | undefined) as Date | null;
  if (!parsed) return null;

  const time = parsed.getTime();
  if (Number.isNaN(time)) return null;

  return new Date(time);
};

const toDateKey = (date: Date) => date.toISOString().split('T')[0];

const startOfDay = (date: Date) => new Date(toDateKey(date));

export const processStreakData = async (userId: string, client = supabase) => {
  const data = (await fetchStudySessions(
    userId,
    { columns: 'start_time' },
    client
  )) as unknown as SessionWithStartTime[];

  const startDates = data
    .map((session) => toValidDate(session.start_time))
    .filter((date): date is Date => date !== null)
    .sort((a, b) => a.getTime() - b.getTime());

  const dates = new Set(startDates.map(toDateKey));

  const today = startOfDay(new Date());
  const todayStr = toDateKey(today);
  const earliest = startDates.length
    ? startOfDay(startDates[0])
    : startOfDay(new Date(today.getFullYear(), today.getMonth() - 1, 1));
  const streakHistory: any[] = [];
  let currentStreak = 0;
  let longestStreak = 0;
  let totalStreakDays = 0;
  let streakCount = 0;

  for (let d = new Date(earliest); d <= today; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    const studied = dates.has(dateStr);

    if (studied) {
      currentStreak++;
      totalStreakDays++;
    } else {
      if (dateStr !== todayStr) {
        if (currentStreak > 0) {
          longestStreak = Math.max(longestStreak, currentStreak);
          streakCount++;
        }
        currentStreak = 0;
      }
    }

    streakHistory.push({
      date: dateStr,
      currentStreak,
      longestStreak,
      totalStreakDays,
    });
  }

  if (currentStreak > 0) {
    longestStreak = Math.max(longestStreak, currentStreak);
    streakCount++;
  }

  const averageStreakLength = streakCount > 0 ? totalStreakDays / streakCount : 0;

  return {
    currentStreak,
    longestStreak,
    totalStreakDays,
    streakHistory,
    averageStreakLength,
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
