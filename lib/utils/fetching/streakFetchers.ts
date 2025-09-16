import { parseSupabaseTimestamp } from '../sessionUtils';
import { fetchStudySessions } from './sessionFetchers';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export const processStreakData = async (userId: string, client = supabase) => {
  const data = await fetchStudySessions(userId, { columns: 'start_time' }, client);
  data.sort(
    (a: any, b: any) =>
      parseSupabaseTimestamp(a.start_time) - parseSupabaseTimestamp(b.start_time)
  );
  const dates = new Set(
    data.map((s: any) =>
      parseSupabaseTimestamp(s.start_time).toISOString().split('T')[0]
    )
  );

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const earliest = data.length
    ? new Date(
      parseSupabaseTimestamp(data[0].start_time)
        .toISOString()
        .split('T')[0]
    )
    : new Date(today.getFullYear(), today.getMonth() - 1, 1);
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
