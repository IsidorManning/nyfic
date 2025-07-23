// Analytics data fetching helpers
import { supabase } from '@/lib/supabaseClient';
import {
  processMonthlyData,
  processDateRangeData,
  processProductivityData,
  processWeeklyData,
  processFocusData,
  processEfficiencyMetrics,
  processAddedTimeData,
} from './processing';
import { parseSupabaseTimestamp, validateTopicId } from './sessionUtils';
import { applySpacedRepetitionDecay } from './spacedRepetitionUtils';

/**
 * Fetch study sessions with optional date range and column selection.
 */
export const fetchStudySessions = async (
  userId,
  { startDate, endDate, columns = '*' } = {},
  client = supabase
) => {
  if (!userId) return [];

  let query = client.from('study_sessions').select(columns).eq('user_id', userId);
  if (startDate) query = query.gte('start_time', startDate.toISOString());
  if (endDate) query = query.lte('start_time', endDate.toISOString());

  const { data, error } = await query;
  if (error) {
    console.error('Error fetching study sessions:', error);
    return [];
  }
  return data || [];
};

/**
 * Fetch session history with optional filters and pagination.
 */
export const fetchSessionHistory = async (
  userId,
  { startDate, endDate, topicId, pomodoroOnly, limit, offset } = {},
  client = supabase
) => {
  if (!userId) return [];

  let query = client
    .from('study_sessions')
    .select('*')
    .eq('user_id', userId);

  const fmt = (d) => d.toISOString().slice(0, 19).replace('T', ' ');
  if (startDate) query = query.gte('start_time', fmt(startDate));
  if (endDate) query = query.lte('start_time', fmt(endDate));
  const validTopicId = validateTopicId(topicId);
  if (validTopicId) query = query.eq('topic_id', validTopicId);
  if (pomodoroOnly) query = query.eq('pomodoro', true);
  if (limit !== undefined) {
    const from = offset || 0;
    query = query.range(from, from + limit - 1);
  }

  query = query.order('start_time', { ascending: false });

  const { data, error } = await query;
  if (error) {
    console.error('Error fetching session history:', error);
    return [];
  }
  return data || [];
};


// --------------------- wrapped processing ---------------------

export const processStreakData = async (userId, client = supabase) => {
  const data = await fetchStudySessions(userId, { columns: 'start_time' }, client = client);
  data.sort((a, b) =>
    parseSupabaseTimestamp(a.start_time) - parseSupabaseTimestamp(b.start_time)
  );
  const dates = new Set(
    data.map((s) =>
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
  const streakHistory = [];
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

// --------------------- higher level fetchers ---------------------

export const fetchMonthlyData = async (userId, date, client = supabase) => {
  const startDate = new Date(date.getFullYear(), date.getMonth(), 1);
  const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const sessions = await fetchStudySessions(userId, { startDate, endDate }, client = client);
  return processMonthlyData(sessions, startDate, endDate);
};

export const fetchMonthlyStudyTime = async (userId, date, client = supabase) => {
  const startDate = new Date(date.getFullYear(), date.getMonth(), 1);
  const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const sessions = await fetchStudySessions(userId, { startDate, endDate }, client = client);
  const processed = sessions.map((s) => ({ ...s, time_studied: s.total_seconds / 3600 }));
  return processMonthlyData(processed, startDate, endDate);
};

export const fetchWeeklyStudyTime = async (userId, endDate = new Date(), client = supabase) => {
  const end = new Date(endDate);
  const start = new Date(end);
  start.setDate(end.getDate() - 6);
  const sessions = await fetchStudySessions(userId, { startDate: start, endDate: end }, client = client);
  const processed = sessions.map((s) => ({ ...s, time_studied: s.total_seconds / 3600 }));
  return processDateRangeData(processed, start, end);
};

export const fetchProductivityData = async (userId, client = supabase) => {
  const sessions = await fetchStudySessions(userId, client = client);
  return processProductivityData(sessions);
};

export const fetchWeeklyData = async (userId, client = supabase) => {
  const sessions = await fetchStudySessions(userId, client = client);
  return processWeeklyData(sessions);
};

export const fetchFocusData = async (userId, client = supabase) => {
  const sessions = await fetchStudySessions(userId, client = client);
  return processFocusData(sessions);
};

export const fetchEfficiencyMetrics = async (userId, client = supabase) => {
  const sessions = await fetchStudySessions(userId, {
    columns: 'pause_count, paused_seconds, break_time, interrupted',
  }, client = client);
  return processEfficiencyMetrics(sessions);
};

export const fetchAddedTimeData = async (userId) => {
  const sessions = await fetchStudySessions(userId, {
    columns: 'added_time, start_time',
  });
  return processAddedTimeData(sessions);
};

export const fetchStreakData = async (userId, client = supabase) => {
  if (!userId) return null;
  try {
    return await processStreakData(userId, client = client);
  } catch (error) {
    console.error('Error fetching streak data:', error);
    return null;
  }
};

export const fetchTopicData = async (userId, client = supabase) => {
  if (!userId) return [];
  try {
    const { data, error } = await client.from('topics').select('*').eq('user_id', userId);
    if (error) throw error;
    const processed = applySpacedRepetitionDecay(data || []);
    return processed;
  } catch (error) {
    console.error('Error fetching topic data with ratings:', error);
    return [];
  }
};

export const fetchTopicDistributionData = async (userId, topicData, client = supabase) => {
  if (!userId) return [];

  try {
    const sessions = await fetchStudySessions(userId, {
      columns: 'topic_name,total_seconds',
    }, client = client);

    const distribution = new Map();

    sessions.forEach((s) => {
      const name = s.topic_name || null;
      if (!name) return;

      const entry = distribution.get(name) || { name, studyTime: 0, sessions: 0 };
      entry.studyTime += s.total_seconds ?? 0;
      entry.sessions += 1;
      distribution.set(name, entry);
    });

    if (Array.isArray(topicData)) {
      topicData.forEach((topic) => {
        if (
          topic?.name &&
          !distribution.has(topic.name) &&
          topic.total_study_time
        ) {
          distribution.set(topic.name, {
            name: topic.name,
            studyTime: topic.total_study_time,
            sessions: 0,
          });
        }
      });
    }

    return Array.from(distribution.values()).sort(
      (a, b) => b.studyTime - a.studyTime,
    );
  } catch (error) {
    console.error('Error fetching topic distribution data:', error);
    return [];
  }
};

export const fetchGoalsData = async (userId, client = supabase) => {
  if (!userId) return [];
  try {
    const { data, error } = await client.from('study_goals').select('*').eq('user_id', userId);
    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching goals data:', error);
    return [];
  }
};

export const fetchWeeklyFocusData = async (userId, startDate, endDate, client = supabase) => {
  const sessions = await fetchStudySessions(userId, { startDate, endDate }, client = client);
  return processFocusData(sessions);
};

export const fetchWeeklySummary = async (userId, client = supabase) => {
  if (!userId) return null;
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 6);

    const sessions = await fetchStudySessions(userId,
      { startDate, endDate }, client = client);

    let totalSeconds = 0;
    let focusSum = 0;
    const topicMap = new Map();

    sessions.forEach((s) => {
      const total = s.total_seconds ?? s.duration ?? 0;
      const breakSec = s.break_time ?? s.break_duration ?? 0;
      const pausedSec = s.paused_seconds ?? 0;
      totalSeconds += total;
      if (total > 0) {
        focusSum += Math.max(0, total - breakSec - pausedSec) / total;
      }
      const topic = s.topic_name || 'None :( Add your current topics in /topics';
      if (topic) {
        topicMap.set(topic, (topicMap.get(topic) || 0) + total);
      }
    });

    const mostStudiedTopic = [...topicMap.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    const focusAvg = sessions.length ? focusSum / sessions.length : 0;

    const streakData = await fetchStreakData(userId, client = client);

    return {
      totalHours: totalSeconds / 3600,
      mostStudiedTopic,
      focusAvg,
      currentStreak: streakData?.currentStreak ?? 0,
    };
  } catch (error) {
    console.error('Error fetching weekly summary:', error);
    return null;
  }
};