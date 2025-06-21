// Utility functions for analytics data fetching and processing
import { supabase } from '@/lib/supabaseClient';

// --------------------- Helper Functions ---------------------
/**
 * Generic helper to fetch study sessions.
 *
 * @param {string} userId      The authenticated user's id.
 * @param {Object} [options]
 * @param {Date}   [options.startDate]  Inclusive start date filter.
 * @param {Date}   [options.endDate]    Inclusive end date filter.
 * @param {string} [options.columns]    Columns to select, defaults to '*'.
 * @returns {Promise<Array>}   Array of sessions or an empty array on error.
 */
export const fetchStudySessions = async (
  userId,
  { startDate, endDate, columns = '*' } = {}
) => {
  if (!userId) return [];

  let query = supabase.from('study_sessions').select(columns).eq('user_id', userId);
  if (startDate) query = query.gte('start_time', startDate.toISOString());
  if (endDate) query = query.lte('start_time', endDate.toISOString());

  const { data, error } = await query;
  if (error) {
    console.error('Error fetching study sessions:', error);
    return [];
  }
  return data || [];
};

// --------------------- Data Processing ---------------------

export const calculateTrend = (values) => {
  const n = values.length;
  if (n < 2) return values;

  const xMean = (n - 1) / 2;
  const yMean = values.reduce((a, b) => a + b, 0) / n;

  let numerator = 0;
  let denominator = 0;

  for (let i = 0; i < n; i++) {
    const xDiff = i - xMean;
    const yDiff = values[i] - yMean;
    numerator += xDiff * yDiff;
    denominator += xDiff * xDiff;
  }

  const slope = numerator / denominator;
  const intercept = yMean - slope * xMean;

  return values.map((_, i) => slope * i + intercept);
};

export const processMonthlyData = (data, startDate, endDate) => {
  const daysInMonth = new Date(
    startDate.getFullYear(),
    startDate.getMonth() + 1,
    0
  ).getDate();

  const result = Array.from({ length: daysInMonth }, (_, i) => ({
    date: new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      i + 1
    )
      .toISOString()
      .split('T')[0],
    hours: 0,
    knowledge_gained: 0,
  }));

  data.forEach((session) => {
    const sessionDate = session.start_time.split('T')[0];
    const index = new Date(sessionDate).getDate() - 1;
    const durationSeconds =
      session.total_seconds != null
        ? session.total_seconds
        : session.duration || 0;
    const durationHours = durationSeconds / 3600;
    result[index].hours += durationHours;
    result[index].knowledge_gained += session.knowledge_gained || 0;
  });

  const trend = calculateTrend(result.map((d) => d.hours));
  return result.map((d, i) => ({ ...d, trend: trend[i] }));
};

export const processDateRangeData = (data, startDate, endDate) => {
  const numDays = Math.round((endDate - startDate) / 86400000) + 1;
  const result = Array.from({ length: numDays }, (_, i) => {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    return {
      date: d.toISOString().split('T')[0],
      hours: 0,
      knowledge_gained: 0,
    };
  });

  data.forEach((session) => {
    const sessionDate = session.start_time.split('T')[0];
    const index = result.findIndex((r) => r.date === sessionDate);
    if (index !== -1) {
      const sec =
        session.total_seconds != null ? session.total_seconds : session.duration || 0;
      result[index].hours += sec / 3600;
      result[index].knowledge_gained += session.knowledge_gained || 0;
    }
  });

  const trend = calculateTrend(result.map((d) => d.hours));
  return result.map((d, i) => ({ ...d, trend: trend[i] }));
};

/**
 * processProductivityData
 *
 * For each hour-of-day (0–23), computes:
 *  - studyHours:       average raw study time per session in **hours**;
 *  - effectiveHours:   average “effective” (active) study time per session in **hours**.
 *
 *
 * Calculation steps for each session:
 * 1. totalSeconds  = session.total_seconds (sec)
 * 2. breakTimeSec  = session.break_time (sec)
 * 3. pausedSec     = session.paused_seconds (sec)
 * 4. effectiveSec  = max(0, totalSeconds - breakTimeSec - pausedSec)  ⇒ **active** study time in sec
 * 5. studyHours    = totalSeconds  / 3600                               ⇒ raw time in **hours**
 * 6. effectiveHours = effectiveSec / 3600                               ⇒ effective time in **hours**
 *
 * Then per-hour aggregates:
 *  - studyHoursSum     = Σ studyHours
 *  - effectiveHoursSum = Σ effectiveHours
 *  - count             = number of sessions
 *
 * Final output per hour:
 *  - studyHours     = studyHoursSum     / count   (hours per session)
 *  - effectiveHours = effectiveHoursSum / count   (hours per session)
 */
export const processProductivityData = (data) => {
  const hourly = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    // sum of raw study hours (optional, you can remove if you only care about effective time)
    studyHoursSum: 0,
    // sum of effective study hours
    effectiveHoursSum: 0,
    count: 0,
  }));

  data.forEach((session) => {
    const hour = new Date(session.start_time.replace(' ', 'T') + 'Z').getHours();    const totalSeconds  = session.total_seconds ?? 0;
    const breakTimeSec  = session.break_time ?? 0;
    const pausedSec     = session.paused_seconds  ?? 0;

    // calculate effective seconds (cannot go below 0)
    const effectiveSec = Math.max(0, totalSeconds - breakTimeSec - pausedSec);

    // accumulate
    hourly[hour].studyHoursSum     += totalSeconds  / 3600;
    hourly[hour].effectiveHoursSum += effectiveSec  / 3600;
    hourly[hour].count             += 1;
  });

  return hourly.map((h) => ({
    hour: h.hour,
    // average raw study hours per session
    studyHours:   h.count > 0 ? h.studyHoursSum     / h.count : 0,
    // average effective hours per session
    effectiveHours: h.count > 0 ? h.effectiveHoursSum / h.count : 0,
  }));
};

export const processWeeklyData = (data) => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const weeklyHours = days.map((day) => ({ day, hours: 0 }));

  data.forEach((session) => {
    // getDay() returns 0 for Sunday, so shift index to make Monday = 0
    const jsDay = new Date(session.start_time.replace(' ', 'T') + 'Z').getDay();
    const dayIndex = (jsDay + 6) % 7;
    const seconds = session.total_seconds;
    weeklyHours[dayIndex].hours += seconds / 3600;  });

  return weeklyHours;
};

/**
 * processFocusData
 *
 * For each hour-of-day (0–23), computes:
 *  - avgFocusRatio: average fraction of session spent actively studying (unitless 0–1)
 *  - avgFocusHours: average active (“focus”) time per session in **hours**
 *
 * Input `data` is an array of session objects with fields:
 *  - total_seconds:   total session length in **seconds**
 *  - break_time:      break time during session in **seconds**
 *  - paused_seconds:  paused time during session in **seconds**
 *  - duration / break_duration: aliases for total_seconds / break_time
 *  - start_time:      ISO timestamp string
 *
 * Calculation steps for each session:
 * 1. totalSec    = session.total_seconds (sec)
 * 2. breakSec    = session.break_time (sec)
 * 3. pausedSec   = session.paused_seconds (sec)
 * 4. activeSec   = max(0, totalSec - breakSec - pausedSec)        ⇒ active study time in sec
 * 5. activeRatio = totalSec > 0 ? activeSec / totalSec : 0        ⇒ unitless ratio (0–1)
 * 6. focusHours  = activeSec / 3600                                ⇒ active study time in hours
 *
 * Then per-hour aggregates:
 *  - ratioSum       = Σ(activeRatio)
 *  - focusHoursSum  = Σ(focusHours)
 *  - count          = number of sessions
 *
 * Final output per hour:
 *  - avgFocusRatio = ratioSum      / count    (unitless, 0–1)
 *  - avgFocusHours = focusHoursSum / count    (hours per session)
 */
export const processFocusData = (data) => {
  const hourly = Array.from({ length: 24 }, (_, i) => ({
    time: `${i}:00`,
    // sum of active ratios
    ratioSum: 0,
    // sum of active (focused) hours
    focusHoursSum: 0,
    count: 0,
  }));

  data.forEach((session) => {
    const hour = new Date(session.start_time.replace(' ', 'T') + 'Z').getHours();    const totalSec    = session.total_seconds   ?? session.duration       ?? 0;
    const breakSec    = session.break_time      ?? session.break_duration ?? 0;
    const pausedSec   = session.paused_seconds  ?? 0;

    // compute active seconds (never negative)
    const activeSec = Math.max(0, totalSec - breakSec - pausedSec);
    // compute ratio safely
    const activeRatio = totalSec > 0 ? activeSec / totalSec : 0;

    hourly[hour].ratioSum       += activeRatio;
    hourly[hour].focusHoursSum  += activeSec / 3600;
    hourly[hour].count          += 1;
  });

  return hourly.map((h) => ({
    time: h.time,
    // average focus ratio (0–1)
    avgFocusRatio: h.count > 0 ? h.ratioSum / h.count : 0,
    // average focused hours per session
    avgFocusHours: h.count > 0 ? h.focusHoursSum / h.count : 0,
  }));
};

export const processEfficiencyMetrics = (data) => {
  const totalSessions = data.length;

  if (totalSessions === 0) {
    return {
      avgPausedMinutes: 0,
      avgPauseCount: 0,
      totalPausedMinutes: 0,
      avgBreakMinutes: 0,
      interruptedCount: 0,
      completedCount: 0,
    };
  }

  const totalPausedSeconds = data.reduce(
    (sum, s) => sum + (s.paused_seconds || 0),
    0
  );
  const totalPauseCount = data.reduce(
    (sum, s) => sum + (s.pause_count || 0),
    0
  );
  const totalBreakSeconds = data.reduce(
    (sum, s) => sum + (s.break_time || 0),
    0
  );
  const interruptedCount = data.filter((s) => s.interrupted).length;
  const completedCount = totalSessions - interruptedCount;

  return {
    avgPausedMinutes: totalPausedSeconds / 60 / totalSessions,
    avgPauseCount: totalPauseCount / totalSessions,
    totalPausedMinutes: totalPausedSeconds / 60,
    avgBreakMinutes: totalBreakSeconds / 60 / totalSessions,
    interruptedCount,
    completedCount,
  };
}

export const processAddedTimeData = (data) => {
  const addedSessions = data.filter((s) => (s.added_time ?? 0) > 0);
  const totalAddedSeconds = data.reduce(
    (sum, s) => sum + (s.added_time ?? 0),
    0,
  );
  const histogramDays = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  const histogram = histogramDays.map((day) => ({ day, minutes: 0 }));
  addedSessions.forEach((s) => {
    if (!s.start_time) return;
    const date = new Date(s.start_time);
    if (isNaN(date)) return;
    const index = (date.getDay() + 6) % 7;
    if (histogram[index]) {
      histogram[index].minutes += (s.added_time ?? 0) / 60;
    }
  });
  return {
    pie: [
      { name: 'Added Time', value: addedSessions.length },
      { name: 'No Added Time', value: data.length - addedSessions.length },
    ],
    histogram,
    avgAddedMinutes: data.length > 0 ? totalAddedSeconds / 60 / data.length : 0,
    avgAddedMinutesWhenAdded:
      addedSessions.length > 0
        ? totalAddedSeconds / 60 / addedSessions.length
        : 0,
  };
};

export const processStreakData = async (userId) => {
  const data = await fetchStudySessions(userId, {
    columns: 'start_time',
  });
  data.sort(
    (a, b) =>
      new Date(a.start_time.replace(' ', 'T') + 'Z') -
      new Date(b.start_time.replace(' ', 'T') + 'Z')
  );
  const dates = new Set(
    data.map((session) =>
      new Date(session.start_time.replace(' ', 'T') + 'Z')
        .toISOString()
        .split('T')[0]
    )  
  );

  const today = new Date();
  const earliest = data.length
    ? new Date(
        new Date(data[0].start_time.replace(' ', 'T') + 'Z')
          .toISOString()
          .split('T')[0]
      )
    : new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const streakHistory = [];
  let currentStreak = 0;
  let longestStreak = 0;
  let totalStreakDays = 0;

  for (let d = new Date(earliest); d <= today; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    const studied = dates.has(dateStr);

    if (studied) {
      currentStreak++;
      totalStreakDays++;
    } else {
      if (currentStreak > 0) {
        longestStreak = Math.max(longestStreak, currentStreak);
        streakCount++;
      }
      currentStreak = 0;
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
    averageStreakLength
  };
};

export const calculateSessionIntervals = (sessions) => {
  if (!sessions || sessions.length < 2) return { intervals: [], averageHours: 0 };

  const sorted = sessions
    .filter((s) => s.start_time && s.end_time)
    .sort(
      (a, b) =>
        new Date(a.start_time.replace(' ', 'T') + 'Z') -
        new Date(b.start_time.replace(' ', 'T') + 'Z')
    );
  const intervals = [];
  for (let i = 1; i < sorted.length; i++) {
    const prevEnd = new Date(sorted[i - 1].end_time.replace(' ', 'T') + 'Z');
    const start = new Date(sorted[i].start_time.replace(' ', 'T') + 'Z');
    intervals.push((start - prevEnd) / 3600000);
  }

  return {
    intervals,
    averageHours:
      intervals.reduce((sum, h) => sum + h, 0) / intervals.length,
  };
};

export const processTopicDataForKnowledge = (topics) => {
  if (!topics || topics.length === 0) return [];
  return topics
    .map((topic) => {
      const theoretical = topic.theoretical != null ? topic.theoretical : 0;
      const practical = topic.practical != null ? topic.practical : 0;
      const problemSolving = topic.problem_solving != null ? topic.problem_solving : 0;

      const ratings = [theoretical, practical, problemSolving];
      const validRatings = ratings.filter((r) => r > 0);

      const averageRating =
        validRatings.length > 0
          ? validRatings.reduce((sum, r) => sum + r, 0) / validRatings.length
          : 0;

      return {
        name: topic.name,
        rating: averageRating,
        theoretical: theoretical,
        practical: practical,
        problemSolving: problemSolving,
        recentPractical: topic.recent_practical,
      };
    })
    .sort((a, b) => b.rating - a.rating);
};

export const generateDummyTopicDistributionData = () => [
  {
    name: 'Mathematics',
    studyTime: 7200,
    sessions: 4,
  },
  {
    name: 'Physics',
    studyTime: 5400,
    sessions: 3,
  },
  {
    name: 'Computer Science',
    studyTime: 10800,
    sessions: 6,
  },
  {
    name: 'Chemistry',
    studyTime: 3600,
    sessions: 2,
  },
];

// --------------------- Data Fetching ---------------------

export const fetchMonthlyData = async (userId, date) => {
  const startDate = new Date(date.getFullYear(), date.getMonth(), 1);
  const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const sessions = await fetchStudySessions(userId, { startDate, endDate });
  return processMonthlyData(sessions, startDate, endDate);
};

export const fetchMonthlyStudyTime = async (userId, date) => {
  const startDate = new Date(date.getFullYear(), date.getMonth(), 1);
  const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const sessions = await fetchStudySessions(userId, { startDate, endDate });
  const processedData = sessions.map((session) => ({
    ...session,
    time_studied: session.total_seconds / 3600,
  }));
  return processMonthlyData(processedData, startDate, endDate);
};

export const fetchWeeklyStudyTime = async (userId, endDate = new Date()) => {
  const end = new Date(endDate);
  const start = new Date(end);
  start.setDate(end.getDate() - 6);
  const sessions = await fetchStudySessions(userId, { startDate: start, endDate: end });
  const processedData = sessions.map((s) => ({ ...s, time_studied: s.total_seconds / 3600 }));
  return processDateRangeData(processedData, start, end);
};

export const fetchProductivityData = async (userId) => {
  const sessions = await fetchStudySessions(userId);
  return processProductivityData(sessions);
};

export const fetchWeeklyData = async (userId) => {
  const sessions = await fetchStudySessions(userId);
  return processWeeklyData(sessions);
};

export const fetchFocusData = async (userId) => {
  const sessions = await fetchStudySessions(userId);
  return processFocusData(sessions);
};

export const fetchEfficiencyMetrics = async (userId) => {
  const sessions = await fetchStudySessions(userId, {
    columns: 'pause_count, paused_seconds, break_time, interrupted',
  });
  return processEfficiencyMetrics(sessions);
};

export const fetchAddedTimeData = async (userId) => {
  const sessions = await fetchStudySessions(userId, {
    columns: 'added_time, start_time',
  });
  return processAddedTimeData(sessions);
};

export const fetchStreakData = async (userId) => {
  if (!userId) return null;
  try {
    return await processStreakData(userId);
  } catch (error) {
    console.error('Error fetching streak data:', error);
    return null;
  }
};

export const fetchTopicData = async (userId) => {
  if (!userId) return [];
  try {
    const { data, error } = await supabase
      .from('topics')
      .select('*')
      .eq('user_id', userId);

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching topic data with ratings:', error);
    return [];
  }
};

export const fetchLearningPathData = (topicData) => {
  if (!topicData || topicData.length === 0) return [];

  return topicData
    .filter((topic) => {
      const isActive = topic.status === 'in_progress' || topic.status === 'reviewing';
      const isPlanned =
        topic.status === 'not_started' && topic.end_date && new Date(topic.end_date) > new Date();
      const isRecentlyMastered =
        topic.status === 'mastered' &&
        topic.end_date &&
        new Date() - new Date(topic.end_date) <= 30 * 24 * 60 * 60 * 1000;
      return isActive || isPlanned || isRecentlyMastered;
    })
    .map((topic) => {
      const theoretical = topic.theoretical || 0;
      const practical = topic.practical || 0;
      const problemSolving = topic.problem_solving || 0;
      const recentPractice = topic.recent_practice || 0;
      const progress = Math.round(((theoretical + practical + problemSolving + recentPractice) / 20) * 100);

      return {
        id: topic.id,
        name: topic.name,
        status: topic.status,
        progress: Math.min(progress, 100),
        startDate: topic.created_at,
        targetDate: topic.end_date,
        prerequisites: [],
        description: topic.description,
        field: topic.field,
        isRecentlyMastered:
          topic.status === 'mastered' &&
          topic.end_date &&
          new Date() - new Date(topic.end_date) <= 30 * 24 * 60 * 60 * 1000,
      };
    })
    .sort((a, b) => {
      const statusOrder = { in_progress: 0, reviewing: 1, not_started: 2, mastered: 3 };
      const statusDiff = statusOrder[a.status] - statusOrder[b.status];
      if (statusDiff !== 0) return statusDiff;
      return new Date(a.startDate) - new Date(b.startDate);
    });
};

export const fetchTopicDistributionData = async (userId, topicData) => {
  if (!userId || !topicData || topicData.length === 0) return [];
  return generateDummyTopicDistributionData();
};

export const fetchGoalsData = async (userId) => {
  if (!userId) return [];
  try {
    const { data, error } = await supabase
      .from('study_goals')
      .select('*')
      .eq('user_id', userId);

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching goals data:', error);
    return [];
  }
};

export const fetchWeeklyFocusData = async (
  userId,
  startDate,
  endDate,
) => {
  const sessions = await fetchStudySessions(userId, { startDate, endDate });
  return processFocusData(sessions);
};
export const fetchWeeklySummary = async (userId) => {
  if (!userId) return null;
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 6);

    const sessions = await fetchStudySessions(userId, { startDate, endDate });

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
      const topic = null ? "None :( Add your current topics in /topics" : s.topic_name;
      if (topic) {
        topicMap.set(topic, (topicMap.get(topic) || 0) + total);
      }
    });

    const mostStudiedTopic = [...topicMap.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    const focusAvg = sessions.length ? focusSum / sessions.length : 0;

    const streakData = await fetchStreakData(userId);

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