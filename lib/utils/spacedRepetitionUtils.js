export function applySpacedRepetitionDecay(topics) {
  const now = new Date();
  const allowedStatuses = ['in_progress', 'reviewing'];

  return topics.map(topic => {
    if (!allowedStatuses.includes(topic.status)) {
      return { ...topic, overdueDays: 0 };
    }
    const lastReviewed = topic.last_reviewed ? new Date(topic.last_reviewed) : null;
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

export async function updateTopicReview(supabase, topicId) {
  if (!topicId) return;
  const { data, error } = await supabase
    .from('topics')
    .select('interval_days, ease_factor')
    .eq('topic_id', topicId)
    .maybeSingle();
  if (error) {
    console.error('Failed to fetch topic for review update:', error);
    return;
  }
  if (!['in_progress', 'reviewing'].includes(data?.status)) return;
  const interval = data?.interval_days || 1;
  const ease = data?.ease_factor || 2.5;
  const newInterval = Math.round(interval * ease);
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