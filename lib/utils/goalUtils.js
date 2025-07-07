import { supabase } from '@/lib/supabaseClient';
import { fetchStudySessions } from './analyticsUtils';
import { parseSupabaseTimestamp } from './sessionUtils';

/**
 * Evaluate all non-challenge study goals and update their progress
 * and status based on completed study sessions.
 *
 * @param {string} userId The authenticated user's id.
 */
export const evaluateStudyGoals = async (userId) => {
  if (!userId) return;

  const { data: goals, error } = await supabase
    .from('study_goals')
    .select('*')
    .eq('user_id', userId)
    .not('goal_type', 'eq', 'challenge')
    .in('goal_status', ['active']);

  if (error) {
    console.error('Error fetching study goals:', error);
    return;
  }

  if (!goals || goals.length === 0) return;

  const earliest = new Date(
    Math.min(...goals.map((g) => new Date(g.start_date).getTime()))
  );
  const sessions = await fetchStudySessions(userId, { startDate: earliest });

  const hoursByDate = {};
  const hoursByTopic = {};
  sessions.forEach((s) => {
    const date = s.start_time.split('T')[0];
    const hrs = (s.total_seconds || 0) / 3600;
    hoursByDate[date] = (hoursByDate[date] || 0) + hrs;
    if (s.topic_id) {
      hoursByTopic[s.topic_id] = (hoursByTopic[s.topic_id] || 0) + hrs;
    }
  });

  for (const goal of goals) {
    const start = new Date(goal.start_date);
    const end = goal.end_date ? new Date(goal.end_date) : new Date();
    const updates = {};

    const sumHours = (rangeStart, rangeEnd) => {
      let total = 0;
      sessions.forEach((s) => {
        const t = parseSupabaseTimestamp(s.start_time);
        if (t >= rangeStart && t <= rangeEnd) {
          total += (s.total_seconds || 0) / 3600;
        }
      });
      return total;
    };

    switch (goal.goal_type) {
      case 'daily_hours':
      case 'weekly_hours': {
        const total = sumHours(start, end);
        updates.current_value = total;
        if (new Date() > end) {
          updates.goal_status = total >= goal.target_value ? 'completed' : 'failed';
        } else {
          if (total >= goal.target_value) {
            updates.goal_status = 'completed';
          } else if (goal.goal_status !== 'active') {
            updates.goal_status = 'active';
          }
        }
        break;
      }
      case 'streak': {
        const dates = new Set();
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
        break;
      }
      case 'habit': {
        let totalDays = 0;
        let metDays = 0;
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
              required =
                Math.floor((d - start) / (1000 * 60 * 60 * 24)) % 2 === 0;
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
        break;
      }
      case 'topic_mastery': {
        const topicHours = hoursByTopic[goal.topic] || 0;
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
        break;
      }
      default:
        break;
    }

    if (Object.keys(updates).length) {
      await supabase.from('study_goals').update(updates).eq('id', goal.id);
    }
  }
};
