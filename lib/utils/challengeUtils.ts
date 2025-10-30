import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchStudySessions } from './fetching/sessionFetchers';
import { createBrowserSupabase } from '@/lib/supabase/browser';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

type ChallengeRequirements = {
  consecutive_days?: number | null;
  min_daily_hours?: number | null;
};

type ChallengeGoal = {
  id: string;
  user_id: string;
  start_date: string;
  end_date: string;
  target_value: number;
  challenge_requirements?: string | null;
  goal_status: string;
};

type StudySession = {
  start_time: string;
  total_seconds?: number | null;
};

const supabase = createBrowserSupabase();

export const evaluateStudyChallenges = async (
  userId: string,
  client: GenericSupabaseClient = supabase
): Promise<void> => {
  if (!userId) return;

  const { data: goals, error } = await client
    .from('study_goals')
    .select('*')
    .eq('user_id', userId)
    .eq('goal_type', 'challenge')
    .in('goal_status', ['active']);

  if (error) {
    console.error('Error fetching active challenges:', error);
    return;
  }

  if (!goals || goals.length === 0) return;

  const typedGoals = goals as ChallengeGoal[];

  const earliest = new Date(
    Math.min(...typedGoals.map((goal) => new Date(goal.start_date).getTime()))
  );

  const sessions = (await fetchStudySessions(userId, { startDate: earliest }, client)) as StudySession[];

  const hoursByDate: Record<string, number> = {};
  sessions.forEach((session) => {
    const dateKey = session.start_time.split('T')[0];
    const hours = (session.total_seconds ?? 0) / 3600;
    hoursByDate[dateKey] = (hoursByDate[dateKey] ?? 0) + hours;
  });

  for (const goal of typedGoals) {
    const start = new Date(goal.start_date);
    const end = new Date(goal.end_date);
    const requirements: ChallengeRequirements = goal.challenge_requirements
      ? JSON.parse(goal.challenge_requirements)
      : {};

    const durationDays = Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1;
    const minDailyHours =
      requirements.min_daily_hours ??
      (requirements.consecutive_days ? goal.target_value / durationDays : null);

    let failed = false;
    let total = 0;
    for (let date = new Date(start); date <= end && date <= new Date(); date.setDate(date.getDate() + 1)) {
      const key = date.toISOString().split('T')[0];
      const hours = hoursByDate[key] ?? 0;
      total += hours;
      if (minDailyHours != null && hours < minDailyHours) {
        failed = true;
        break;
      }
    }

    if (failed) {
      const { error: updateError } = await client
        .from('study_goals')
        .update({ goal_status: 'failed', current_value: total })
        .eq('id', goal.id);
      if (updateError) {
        console.error('Error updating failed challenge goal:', updateError);
      }
      continue;
    }

    const updates: Record<string, unknown> = { current_value: total };
    if (new Date() > end) {
      updates.goal_status = total >= goal.target_value ? 'completed' : 'failed';
    } else if (goal.goal_status !== 'active') {
      updates.goal_status = 'active';
    }

    const { error: challengeError } = await client
      .from('study_goals')
      .update(updates)
      .eq('id', goal.id);
    if (challengeError) {
      console.error('Error updating challenge goal:', challengeError);
    }
  }
};
