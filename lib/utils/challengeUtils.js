import { fetchStudySessions } from './fetching/sessionFetchers';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();
/**
 * Evaluate active study challenge goals and update their status.
 *
 * Challenges are expected to have `start_date`, `end_date`, and
 * `target_value` in hours. Requirements may include `consecutive_days`
 * and `min_daily_hours`.
 *
 * @param {string} userId The authenticated user's id.
 */
export const evaluateStudyChallenges = async (userId) => {
  if (!userId) return;

  const { data: goals, error } = await supabase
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

  const earliest = new Date(
    Math.min(...goals.map((g) => new Date(g.start_date).getTime()))
  );
  const sessions = await fetchStudySessions(userId, { startDate: earliest });

  const hoursByDate = {};
  sessions.forEach((s) => {
    const date = s.start_time.split('T')[0];
    const hrs = (s.total_seconds || 0) / 3600;
    hoursByDate[date] = (hoursByDate[date] || 0) + hrs;
  });

  for (const goal of goals) {
    const start = new Date(goal.start_date);
    const end = new Date(goal.end_date);
    const requirements = goal.challenge_requirements
      ? JSON.parse(goal.challenge_requirements)
      : {};
    const days =
      Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
    const minDaily =
      requirements.min_daily_hours ||
      (requirements.consecutive_days ? goal.target_value / days : null);

    let failed = false;
    let total = 0;
    for (let d = new Date(start); d <= end && d <= new Date(); d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      const hrs = hoursByDate[dateStr] || 0;
      total += hrs;
      if (minDaily != null && hrs < minDaily) {
        failed = true;
        break;
      }
    }

    if (failed) {
      const { error } = await supabase
        .from('study_goals')
        .update({ goal_status: 'failed', current_value: total })
        .eq('id', goal.id);
      if (error) {
        console.error('Error updating failed challenge goal:', error);
      }
      continue;
    }

    const updates = { current_value: total };
    if (new Date() > end) {
      if (total >= goal.target_value) {
        updates.goal_status = 'completed';
      } else {
        updates.goal_status = 'failed';
      }
    } else if (goal.goal_status !== 'active') {
      updates.goal_status = 'active';
    }

    const { error } = await supabase
      .from('study_goals')
      .update(updates)
      .eq('id', goal.id);
    if (error) {
      console.error('Error updating challenge goal:', error);
    }
  }
};

