import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchStudySessions } from './fetching/sessionFetchers';
import { parseSupabaseTimestamp } from './sessionUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

type StudyGoal = {
  id: string;
  user_id: string;
  start_date: string;
  end_date?: string | null;
  goal_type: string;
  goal_status: string;
  target_value: number;
  topic?: string | null;
  topic_hours_theoretical?: number | null;
  topic_hours_practical?: number | null;
  topic_hours_problem_solving?: number | null;
  streak_target?: number | null;
  habit_frequency?: string | null;
};

type StudySession = {
  start_time: string;
  total_seconds?: number | null;
  topic_id?: string | null;
};

type GoalUpdates = Record<string, unknown>;

const supabase = createBrowserSupabase();

const isStudySession = (value: unknown): value is StudySession => {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as { start_time?: unknown };
  return typeof candidate.start_time === 'string';
};

const getWeekKey = (date: Date): string => {
  const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utcDate.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${utcDate.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
};

const fetchActiveGoals = async (
  userId: string,
  client: GenericSupabaseClient
): Promise<StudyGoal[]> => {
  const { data, error } = await client
    .from('study_goals')
    .select('*')
    .eq('user_id', userId)
    .not('goal_type', 'eq', 'challenge')
    .in('goal_status', ['active']);

  if (error) {
    console.error('Error fetching study goals:', error);
    return [];
  }

  return (data ?? []) as StudyGoal[];
};

const bucketSessions = (sessions: StudySession[]) => {
  const hoursByDate: Record<string, number> = {};
  const hoursByWeek: Record<string, number> = {};
  const hoursByTopic: Record<string, number> = {};

  sessions.forEach((session) => {
    const [dateKey] = session.start_time.split('T');
    if (!dateKey) return;
    const parsed = parseSupabaseTimestamp(session.start_time) as Date;
    const hours = (session.total_seconds ?? 0) / 3600;
    hoursByDate[dateKey] = (hoursByDate[dateKey] ?? 0) + hours;
    const weekKey = getWeekKey(parsed);
    hoursByWeek[weekKey] = (hoursByWeek[weekKey] ?? 0) + hours;
    if (session.topic_id) {
      hoursByTopic[session.topic_id] = (hoursByTopic[session.topic_id] ?? 0) + hours;
    }
  });

  return { hoursByDate, hoursByWeek, hoursByTopic };
};

const evalDailyHours = (
  goal: StudyGoal,
  start: Date,
  end: Date,
  hoursByDate: Record<string, number>
): GoalUpdates => {
  const updates: GoalUpdates = {};
  const today = new Date();
  const rangeEnd = end < today ? end : today;
  let total = 0;
  let days = 0;

  for (const date = new Date(start); date <= rangeEnd; date.setDate(date.getDate() + 1)) {
    const iso = date.toISOString();
    const [keyPart] = iso.split('T');
    const key = keyPart ?? iso;
    const hours = hoursByDate[key] ?? 0;
    total += Math.min(hours, goal.target_value);
    days += 1;
  }

  updates.current_value = total;
  const required = goal.target_value * days;
  if (today > end) {
    updates.goal_status = total >= required ? 'completed' : 'failed';
  } else if (total >= required) {
    updates.goal_status = 'completed';
  } else if (goal.goal_status !== 'active') {
    updates.goal_status = 'active';
  }
  return updates;
};

const evalWeeklyHours = (
  goal: StudyGoal,
  start: Date,
  end: Date,
  hoursByWeek: Record<string, number>
): GoalUpdates => {
  const updates: GoalUpdates = {};
  const today = new Date();
  const rangeEnd = end < today ? end : today;

  const getWeekStart = (date: Date) => {
    const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const day = utcDate.getUTCDay() || 7;
    utcDate.setUTCDate(utcDate.getUTCDate() - (day - 1));
    return utcDate;
  };

  let total = 0;
  let weeks = 0;
  for (let date = new Date(start); date <= rangeEnd;) {
    const weekStart = getWeekStart(date);
    const key = getWeekKey(weekStart);
    const hours = hoursByWeek[key] ?? 0;
    total += Math.min(hours, goal.target_value);
    weeks += 1;
    date = new Date(weekStart);
    date.setUTCDate(date.getUTCDate() + 7);
  }

  updates.current_value = total;
  const required = goal.target_value * weeks;
  if (today > end) {
    updates.goal_status = total >= required ? 'completed' : 'failed';
  } else if (total >= required) {
    updates.goal_status = 'completed';
  } else if (goal.goal_status !== 'active') {
    updates.goal_status = 'active';
  }
  return updates;
};

const evalStreak = (goal: StudyGoal, start: Date, sessions: StudySession[]): GoalUpdates => {
  const updates: GoalUpdates = {};
  const dates = new Set<string>();
  sessions.forEach((session) => {
    const timestamp = new Date(session.start_time);
    if (timestamp >= start) {
      const [key] = session.start_time.split('T');
      if (key) {
        dates.add(key);
      }
    }
  });
  let streak = 0;
  for (const date = new Date(start); date <= new Date(); date.setDate(date.getDate() + 1)) {
    const iso = date.toISOString();
    const [keyPart] = iso.split('T');
    const key = keyPart ?? iso;
    if (dates.has(key)) {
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

const evalHabit = (
  goal: StudyGoal,
  start: Date,
  end: Date,
  hoursByDate: Record<string, number>
): GoalUpdates => {
  const updates: GoalUpdates = {};
  let totalDays = 0;
  let metDays = 0;

  for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
    const day = date.getDay();
    const iso = date.toISOString();
    const [keyPart] = iso.split('T');
    const key = keyPart ?? iso;
    const hasSession = (hoursByDate[key] ?? 0) > 0;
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
        required = Math.floor((date.getTime() - start.getTime()) / 86_400_000) % 2 === 0;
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

const evalTopicMastery = (
  goal: StudyGoal,
  hoursByTopic: Record<string, number>
): GoalUpdates => {
  const updates: GoalUpdates = {};
  const topicHours = goal.topic ? hoursByTopic[goal.topic] ?? 0 : 0;
  const target =
    (goal.topic_hours_theoretical ?? 0) +
    (goal.topic_hours_practical ?? 0) +
    (goal.topic_hours_problem_solving ?? 0) ||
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

export const evaluateStudyGoals = async (
  userId: string,
  client: GenericSupabaseClient = supabase
): Promise<void> => {
  if (!userId) return;

  const goals = await fetchActiveGoals(userId, client);
  if (!goals.length) return;

  const earliest = new Date(
    Math.min(...goals.map((goal) => new Date(goal.start_date).getTime()))
  );
  const rawSessions = (await fetchStudySessions(userId, { startDate: earliest }, client)) as unknown;
  const sessions: StudySession[] = Array.isArray(rawSessions)
    ? rawSessions.filter(isStudySession)
    : [];
  const { hoursByDate, hoursByWeek, hoursByTopic } = bucketSessions(sessions);

  for (const goal of goals) {
    const start = new Date(goal.start_date);
    const end = goal.end_date ? new Date(goal.end_date) : new Date();

    let updates: GoalUpdates = {};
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

    if (Object.keys(updates).length) {
      await client.from('study_goals').update(updates).eq('id', goal.id);
    }
  }
};
