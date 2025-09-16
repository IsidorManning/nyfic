import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

// Toggle for enabling spaced repetition logic. When false, decay calculations
// and interval updates are skipped. This allows the feature to be disabled
// without removing the underlying implementation.
export const ENABLE_SPACED_REPETITION = false


/*
Called when topics are fetched (e.g., inside useTopics or the /topics page).
It calculates the “decayed” knowledge for display when topics are loaded.

It doesn’t persist changes in the database. Instead, it adjusts each topic’s 
knowledge values in memory based on how overdue the topic is, then adds an overdueDays 
field. This allows the UI to display knowledge as if decay has already taken effect 
without altering the database directly.
*/
export function applySpacedRepetitionDecay(topics) {
  if (!ENABLE_SPACED_REPETITION) {
    return topics.map(topic => ({ ...topic, overdueDays: 0 }));
  }

  const now = new Date();
  const allowedStatuses = ['in_progress', 'reviewing'];

  return topics.map(topic => {
    const lastReviewed = topic.last_reviewed;
    if (!allowedStatuses.includes(topic.status) || !lastReviewed) {
      return { ...topic, overdueDays: 0 };
    }

    const interval = topic.interval_days || 1;
    let overdueDays = 0;
    let theoretical = topic.theoretical;
    let practical = topic.practical;
    let problem_solving = topic.problem_solving;
    let recent_practice = topic.recent_practice;

    if (lastReviewed) {
      const daysSince = Math.floor((now - lastReviewed) / 86400000);
      overdueDays = daysSince - interval;
      if (overdueDays > 0) {
        const decay = Math.min(overdueDays * 0.1, 4);
        const dec = val => Math.max(1, parseFloat((val - decay).toFixed(1)));
        theoretical = dec(theoretical);
        practical = dec(practical);
        problem_solving = dec(problem_solving);
        recent_practice = dec(recent_practice);
      }
    }

    const average_knowledge = (
      (Number(theoretical) + Number(practical) + Number(problem_solving) + Number(recent_practice)) / 4
    ).toFixed(2);

    return {
      ...topic,
      theoretical,
      practical,
      problem_solving,
      recent_practice,
      average_knowledge,
      overdueDays: overdueDays > 0 ? overdueDays : 0,
    };
  });
}

/*
Invoked when a study session ends (in useSessionManager).
It manages the spaced‑repetition schedule (interval and next review) 
after the user completes a session.

This updates the database fields for spaced repetition 
(like last_reviewed, interval_days, ease_factor, and next_review). 
It doesn’t decrement knowledge; rather, it sets up the next interval 
so future decay can be calculated.
*/
export async function updateTopicReview(topicId) {
  if (!ENABLE_SPACED_REPETITION || !topicId) return;

  const { data, error } = await supabase
    .from('topics')
    .select('interval_days, ease_factor, status')
    .eq('topic_id', topicId)
    .maybeSingle();
  if (error) {
    console.error('Failed to fetch topic for review update:', error);
    return;
  }
  if (!['in_progress', 'reviewing'].includes(data?.status)) return;
  const interval = Number(data?.interval_days) || 1;
  const ease = Number(data?.ease_factor) || 2.5;
  const MAX_INTERVAL = 3650; // cap at ~10 years
  const newInterval = Math.min(Math.round(interval * ease), MAX_INTERVAL);
  const lastReviewed = new Date();
  const nextReview = new Date(lastReviewed.getTime() + newInterval * 86400000);
  const { error: updateError } = await supabase
    .from('topics')
    .update({
      last_reviewed: lastReviewed.toISOString(),
      interval_days: newInterval,
      ease_factor: ease,
      next_review: nextReview.toISOString(),
    })
    .eq('topic_id', topicId);
  if (updateError) {
    console.error('Failed to update spaced repetition fields:', updateError);
  }
}