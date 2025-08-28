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
import { getUserTimezone, toLocalDayKey } from './time';

// Get the start of the week (Monday) for a given date
const getWeekStart = (date) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const diffToMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - diffToMonday);
  return start;
};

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

  if (startDate) query = query.gte('start_time', startDate.toISOString());
  if (endDate) query = query.lte('start_time', endDate.toISOString());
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

export const fetchMonthlySessions = async (userId, date) => {
  const startDate = new Date(date.getFullYear(), date.getMonth(), 1);
  const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return await fetchStudySessions(userId, {
    startDate,
    endDate,
    columns:
      'start_time,total_seconds,break_time,paused_seconds',
  });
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

export const fetchAIUsage = async (userId, client = supabase) => {
  if (!userId) return null;
  try {
    const { data, error } = await client
      .from('ai_usage')
      .select('message_count, conversation_count')
      .eq('user_id', userId)
      .single();
    if (error) {
      // If no row exists yet return zeros instead of throwing
      if (error.code === 'PGRST116' || error.message?.includes('0 rows')) {
        return { message_count: 0, conversation_count: 0 };
      }
      throw error;
    }
    return data || { message_count: 0, conversation_count: 0 };
  } catch (error) {
    console.error('Error fetching AI usage:', error);
    return null;
  }
};

export const fetchStudyStats = async (userId, date = new Date(), client = supabase) => {
  if (!userId) return null;
  try {
    const allSessions = await fetchStudySessions(
      userId,
      { columns: 'total_seconds,break_time,paused_seconds,start_time,topic_name' },
      client = client,
    );

    const startDate = new Date(date.getFullYear(), date.getMonth(), 1);
    const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    const dailyMap = new Map();
    const allDailyMap = new Map();
    const weekMap = new Map();
    const daySet = new Set();

    const weekdayTotals = Array(7).fill(0);
    const hourlyTotals = Array(24).fill(0);

    let weekSeconds = 0;
    let weekFocusSum = 0;
    let weekSessionCount = 0;
    const weekTopicMap = new Map();
    const allTopicMap = new Map();
    const weekDaySet = new Set();

    const tz = getUserTimezone();
    const now = new Date();
    const startOfWeek = getWeekStart(now);

    allSessions.forEach((s) => {
      const startTime = new Date(s.start_time);
      const dateKey = toLocalDayKey(startTime, tz);
      const total = s.total_seconds ?? s.duration ?? 0;
      const breakSec = s.break_time ?? s.break_duration ?? 0;
      const pausedSec = s.paused_seconds ?? 0;
      const topic = s.topic_name || 'None';

      const dow = startTime.getDay();
      weekdayTotals[dow] += total;
      const hour = startTime.getHours();
      hourlyTotals[hour] += total;

      // aggregate all-time data
      allDailyMap.set(dateKey, (allDailyMap.get(dateKey) || 0) + total);

      // aggregate month data
      if (startTime >= startDate && startTime <= endDate) {
        dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + total);
      }

      // best day/week and streak across all time
      daySet.add(dateKey);
      const weekStart = getWeekStart(startTime);
      const weekKey = weekStart.toISOString().split('T')[0];
      weekMap.set(weekKey, (weekMap.get(weekKey) || 0) + total);

      // week-specific metrics
      if (startTime >= startOfWeek && startTime <= now) {
        weekSeconds += total;
        if (total > 0) {
          weekFocusSum += Math.max(0, total - breakSec - pausedSec) / total;
          weekDaySet.add(dateKey);
        }
        weekSessionCount += 1;
        if (topic) weekTopicMap.set(topic, (weekTopicMap.get(topic) || 0) + total);
      }

      if (topic) {
        allTopicMap.set(topic, (allTopicMap.get(topic) || 0) + total);
      }
    });

    // build month array with precise hour values
    const monthData = [];
    let totalHours = 0;
    let daysFocused = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(date.getFullYear(), date.getMonth(), day);
      const key = toLocalDayKey(d, tz);
      const secs = dailyMap.get(key) || 0;
      const hours = secs / 3600;
      totalHours += hours;
      if (hours > 0) daysFocused += 1;
      monthData.push({ date: key, hours });
    }

    const avgHours = daysFocused ? totalHours / daysFocused : 0;

    // best day across all time
    let bestDay = null;
    allDailyMap.forEach((seconds, dateStr) => {
      if (!bestDay || seconds > bestDay.seconds) {
        bestDay = { date: dateStr, seconds };
      }
    });

    // best week
    let bestWeek = { week: null, seconds: 0 };
    weekMap.forEach((seconds, week) => {
      if (seconds > bestWeek.seconds) bestWeek = { week, seconds };
    });

    // best streak
    const sortedDates = Array.from(daySet).sort();
    let bestStreak = 0;
    let current = 0;
    let prev = null;
    sortedDates.forEach((dateStr) => {
      if (prev) {
        const diff = (new Date(dateStr) - new Date(prev)) / 86400000;
        current = diff === 1 ? current + 1 : 1;
      } else {
        current = 1;
      }
      if (current > bestStreak) bestStreak = current;
      prev = dateStr;
    });

    const weekFocusAvg = weekSessionCount ? weekFocusSum / weekSessionCount : 0;
    const topTopicWeek = [...weekTopicMap.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    const topTopicAllTime = [...allTopicMap.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;

    const totalAllSeconds = Array.from(allDailyMap.values()).reduce(
      (sum, seconds) => sum + seconds,
      0,
    );
    const avgDailyHours = allDailyMap.size
      ? totalAllSeconds / allDailyMap.size / 3600
      : 0;

    const avgSessionHours = allSessions.length
      ? totalAllSeconds / allSessions.length / 3600
      : 0;

    return {
      daysFocused,
      daysInMonth,
      avgHours,
      totalHours,
      bestDay,
      bestWeek,
      bestStreak,
      weekSeconds,
      weekFocusAvg,
      topTopicWeek,
      topTopicAllTime,
      weekdayTotals,
      hourlyTotals,
      avgDailyHours,
      avgSessionHours,
    };
  } catch (error) {
    console.error('Error fetching monthly stats:', error);
    return null;
  }
};
