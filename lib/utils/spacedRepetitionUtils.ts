import type { SupabaseClient } from '@supabase/supabase-js';
import { createBrowserSupabase } from '@/lib/supabase/browser';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

type TopicRecord = {
  status?: string | null;
  last_reviewed?: Date | null;
  interval_days?: number | null;
  theoretical?: number | null;
  practical?: number | null;
  problem_solving?: number | null;
  recent_practice?: number | null;
  average_knowledge?: number | string | null;
};

type TopicRow = {
  interval_days?: number | null;
  ease_factor?: number | null;
  status?: string | null;
};

const supabase = createBrowserSupabase();

export const ENABLE_SPACED_REPETITION = false as const;

export function applySpacedRepetitionDecay<T extends TopicRecord>(
  topics: T[]
): Array<T & { overdueDays: number }> {
  if (!ENABLE_SPACED_REPETITION) {
    return topics.map((topic) => ({ ...topic, overdueDays: 0 }));
  }

  const now = new Date();
  const allowedStatuses = ['in_progress', 'reviewing'];

  return topics.map((topic) => {
    const lastReviewed = topic.last_reviewed as unknown as Date | null;
    if (!allowedStatuses.includes(topic.status ?? '') || !lastReviewed) {
      return { ...topic, overdueDays: 0 };
    }

    const interval = topic.interval_days ?? 1;
    let overdueDays = 0;
    let theoretical = topic.theoretical ?? 0;
    let practical = topic.practical ?? 0;
    let problemSolving = topic.problem_solving ?? 0;
    let recentPractice = topic.recent_practice ?? 0;

    const daysSince = Math.floor((now.getTime() - Number(lastReviewed)) / 86_400_000);
    overdueDays = daysSince - interval;
    if (overdueDays > 0) {
      const decay = Math.min(overdueDays * 0.1, 4);
      const dec = (value: number) => Math.max(1, parseFloat((value - decay).toFixed(1)));
      theoretical = dec(theoretical);
      practical = dec(practical);
      problemSolving = dec(problemSolving);
      recentPractice = dec(recentPractice);
    }

    const averageKnowledge = (
      (Number(theoretical) +
        Number(practical) +
        Number(problemSolving) +
        Number(recentPractice)) /
      4
    ).toFixed(2);

    return {
      ...topic,
      theoretical,
      practical,
      problem_solving: problemSolving,
      recent_practice: recentPractice,
      average_knowledge: averageKnowledge,
      overdueDays: overdueDays > 0 ? overdueDays : 0,
    };
  });
}

export async function updateTopicReview(
  topicId: string | null | undefined,
  client: GenericSupabaseClient = supabase
): Promise<void> {
  if (!ENABLE_SPACED_REPETITION || !topicId) return;

  const { data, error } = await client
    .from('topics')
    .select('interval_days, ease_factor, status')
    .eq('topic_id', topicId)
    .maybeSingle<TopicRow>();

  if (error) {
    console.error('Failed to fetch topic for review update:', error);
    return;
  }

  if (!data || !['in_progress', 'reviewing'].includes(data.status ?? '')) return;

  const interval = Number(data.interval_days ?? 1);
  const ease = Number(data.ease_factor ?? 2.5);
  const MAX_INTERVAL = 3650;
  const newInterval = Math.min(Math.round(interval * ease), MAX_INTERVAL);
  const lastReviewed = new Date();
  const nextReview = new Date(lastReviewed.getTime() + newInterval * 86_400_000);

  const { error: updateError } = await client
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
