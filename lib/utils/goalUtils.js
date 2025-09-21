import { fetchStudySessions } from './fetching/sessionFetchers';
import { parseSupabaseTimestamp } from './sessionUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();
/**
 * Return the ISO week key (YYYY-W##) for a given date.
 * @param {Date} d JavaScript date in UTC
 */
const getWeekKey = (d) => {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = date.getUTCDay() || 7; // ISO week, Monday start
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
};

/**
 * Fetch all active, non-challenge goals for the user.
 */
const fetchActiveGoals = async (userId) => {
  const { data, error } = await supabase
    .from('study_goals')
    .select('*')
    .eq('user_id', userId)
    .not('goal_type', 'eq', 'challenge')
    .in('goal_status', ['active']);

  if (error) {
    console.error('Error fetching study goals:', error);
    return [];
  }

  return data || [];
};

/**
 * Bucket study sessions by date, week and topic for quick lookup.
 */
const bucketSessions = (sessions) => {
  const hoursByDate = {};
  const hoursByWeek = {};
  const hoursByTopic = {};

  sessions.forEach((s) => {
    // Parse each session and accumulate hours into different buckets
    const date = s.start_time.split('T')[0];
    const t = parseSupabaseTimestamp(s.start_time);
    const hrs = (s.total_seconds || 0) / 3600;
    // Per calendar day
    hoursByDate[date] = (hoursByDate[date] || 0) + hrs;
    // Per ISO week
    const weekKey = getWeekKey(t);
    hoursByWeek[weekKey] = (hoursByWeek[weekKey] || 0) + hrs;
    // Per topic id
    if (s.topic_id) {
      hoursByTopic[s.topic_id] = (hoursByTopic[s.topic_id] || 0) + hrs;
    }
  });

  return { hoursByDate, hoursByWeek, hoursByTopic };
};
/**
 * Calculate progress for a daily study hours goal.
 */
const evalDailyHours = (goal, start, end, hoursByDate) => {
  let updates = {};
  const today = new Date();
  const rangeEnd = end < today ? end : today;
  let total = 0;
  let days = 0;
  // Sum the hours for each calendar day in the range
  for (let d = new Date(start); d <= rangeEnd; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    const hrs = hoursByDate[dateStr] || 0;
    total += Math.min(hrs, goal.target_value);
    days += 1;
  }
  updates.current_value = total;
  const required = goal.target_value * days;
  if (today > end) {
    updates.goal_status = total >= required ? 'completed' : 'failed';
  } else {
    if (total >= required) {
      updates.goal_status = 'completed';
    } else if (goal.goal_status !== 'active') {
      updates.goal_status = 'active';
    }
  }
  return updates;
};

/**
 * Calculate progress for a weekly study hours goal.
 */
const evalWeeklyHours = (goal, start, end, hoursByWeek) => {
  const updates = {};
  const today = new Date();
  const rangeEnd = end < today ? end : today;
  const getWeekStart = (d) => {
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() - (day - 1));
    return date;
  };
  let total = 0;
  let weeks = 0;
  // Walk week by week, capping hours at the target value for each bucket
  for (let d = new Date(start); d <= rangeEnd;) {
    const wkStart = getWeekStart(d);
    const key = getWeekKey(wkStart);
    const hrs = hoursByWeek[key] || 0;
    total += Math.min(hrs, goal.target_value);
    weeks += 1;
    d = new Date(wkStart);
    d.setUTCDate(d.getUTCDate() + 7);
  }
  updates.current_value = total;
  const required = goal.target_value * weeks;
  if (today > end) {
    updates.goal_status = total >= required ? 'completed' : 'failed';
  } else {
    if (total >= required) {
      updates.goal_status = 'completed';
    } else if (goal.goal_status !== 'active') {
      updates.goal_status = 'active';
    }
  }
  return updates;
};

/**
 * Determine the user's current streak of consecutive study days.
 */
const evalStreak = (goal, start, sessions) => {
  const updates = {};
  const dates = new Set();
  // Collect unique study dates starting from the goal's start
  sessions.forEach((s) => {
    const t = new Date(s.start_time);
    if (t >= start) dates.add(s.start_time.split('T')[0]);
  });
  let streak = 0;
  for (let d = new Date(start); d <= new Date(); d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    if (dates.has(dateStr)) {
      streak += 1;
    } else {
      streak = 0;
    }
  }
  updates.current_value = streak;
  if (goal.streak_target && streak >= goal.streak_target) {
    updates.goal_status = 'completed';
  } else if (goal.end_date && new Date() > new Date(goal.end_date)) {
    updates.goal_status = 'failed';
  } else if (goal.goal_status !== 'active') {
    updates.goal_status = 'active';
  }
  return updates;
};

/**
 * Evaluate habit goals (e.g. study every weekday).
 */
const evalHabit = (goal, start, end, hoursByDate) => {
  const updates = {};
  let totalDays = 0;
  let metDays = 0;
  // Iterate over each day and check if a session was required and completed
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const day = d.getDay();
    const dateStr = d.toISOString().split('T')[0];
    const hasSession = hoursByDate[dateStr] > 0;
    let required = false;
    switch (goal.habit_frequency) {
      case 'daily':
        required = true;
        break;
      case 'weekdays':
        required = day >= 1 && day <= 5;
        break;
      case 'weekends':
        required = day === 0 || day === 6;
        break;
      case 'alternate':
        required = Math.floor((d - start) / (1000 * 60 * 60 * 24)) % 2 === 0;
        break;
      default:
        required = true;
    }
    if (required) {
      totalDays += 1;
      if (hasSession) metDays += 1;
    }
  }
  updates.current_value = metDays;
  if (new Date() > end) {
    updates.goal_status = metDays >= totalDays ? 'completed' : 'failed';
  } else if (metDays >= totalDays && totalDays > 0) {
    updates.goal_status = 'completed';
  } else if (goal.goal_status !== 'active') {
    updates.goal_status = 'active';
  }
  return updates;
};

/**
 * Compute progress for topic mastery goals.
 */
const evalTopicMastery = (goal, hoursByTopic) => {
  const updates = {};
  const topicHours = hoursByTopic[goal.topic] || 0;
  // Required hours may come from individual components or a simple target value
  const target =
    (goal.topic_hours_theoretical || 0) +
    (goal.topic_hours_practical || 0) +
    (goal.topic_hours_problem_solving || 0) ||
    goal.target_value;
  updates.current_value = topicHours;
  if (topicHours >= target) {
    updates.goal_status = 'completed';
  } else if (goal.end_date && new Date() > new Date(goal.end_date)) {
    updates.goal_status = 'failed';
  } else if (goal.goal_status !== 'active') {
    updates.goal_status = 'active';
  }
  return updates;
};

/**
 * Evaluate all non-challenge study goals and update their progress
 * and status based on completed study sessions.
 *
 * @param {string} userId The authenticated user's id.
 */
export const evaluateStudyGoals = async (userId) => {
  if (!userId) return;

  // Fetch all active goals for this user
  const goals = await fetchActiveGoals(userId);
  if (!goals.length) return; // nothing to evaluate

  // Pull sessions starting from the earliest goal start date
  const earliest = new Date(
    Math.min(...goals.map((g) => new Date(g.start_date).getTime()))
  );
  const sessions = await fetchStudySessions(userId, { startDate: earliest });

  // Pre-compute totals by day, week and topic so goal checks are fast
  const { hoursByDate, hoursByWeek, hoursByTopic } = bucketSessions(sessions);

  for (const goal of goals) {
    const start = new Date(goal.start_date);
    const end = goal.end_date ? new Date(goal.end_date) : new Date();
    let updates = {};

    // Delegate to a specific evaluator based on goal type
    switch (goal.goal_type) {
      case 'daily_hours':
        updates = evalDailyHours(goal, start, end, hoursByDate);
        break;
      case 'weekly_hours':
        updates = evalWeeklyHours(goal, start, end, hoursByWeek);
        break;
      case 'streak':
        updates = evalStreak(goal, start, sessions);
        break;
      case 'habit':
        updates = evalHabit(goal, start, end, hoursByDate);
        break;
      case 'topic_mastery':
        updates = evalTopicMastery(goal, hoursByTopic);
        break;
      default:
        updates = {};
    }
    // Persist any status or progress changes
    if (Object.keys(updates).length) {
      await supabase
        .from('study_goals')
        .update(updates)
        .eq('id', goal.id);
    }
  }
};