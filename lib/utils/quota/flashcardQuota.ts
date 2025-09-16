import {
  FLASHCARD_MONTHLY_LIMITS,
  FLASHCARD_SET_LIMITS,
  CARDS_PER_SET_LIMITS,
} from '../constants';
import { getUserPlan, getTableCount } from '../subscriptionUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export const getMonthlyAIFlashcardCount = async (userId, client = supabase) => {
  if (!userId) return 0;
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  const { count } = await client
    .from('flashcards')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('ai_generated', true)
    .gte('created_at', start.toISOString());
  return count || 0;
};

export const canGenerateFlashcards = async (
  userId,
  requested = 1,
  client = supabase
) => {
  const plan = await getUserPlan(userId, client);
  const limit = FLASHCARD_MONTHLY_LIMITS[plan] ?? FLASHCARD_MONTHLY_LIMITS.free;
  if (!isFinite(limit)) return true;
  const current = await getMonthlyAIFlashcardCount(userId, client);
  return current + requested <= limit;
};

export const getFlashcardSetCount = async (userId, client = supabase) => {
  return getTableCount('flashcard_sets', userId, client);
};

export const canAddFlashcardSet = async (userId, client = supabase) => {
  const plan = await getUserPlan(userId, client);
  const limit = FLASHCARD_SET_LIMITS[plan] ?? FLASHCARD_SET_LIMITS.free;
  if (!isFinite(limit)) return true;
  const count = await getFlashcardSetCount(userId, client);
  return count < limit;
};

export const getFlashcardSetQuota = async (userId, client = supabase) => {
  const plan = await getUserPlan(userId, client);
  const limit = FLASHCARD_SET_LIMITS[plan] ?? FLASHCARD_SET_LIMITS.free;
  const count = await getFlashcardSetCount(userId, client);
  const remaining = isFinite(limit) ? Math.max(limit - count, 0) : Infinity;
  return { plan, limit, count, remaining };
};

export const getFlashcardCountInSet = async (setId, client = supabase) => {
  if (!setId) return 0;
  const { count } = await client
    .from('flashcards')
    .select('*', { count: 'exact', head: true })
    .eq('set_id', setId);
  return count || 0;
};

export const canAddFlashcardsToSet = async (
  userId,
  setId,
  requested = 1,
  client = supabase
) => {
  const plan = await getUserPlan(userId, client);
  const limit = CARDS_PER_SET_LIMITS[plan] ?? CARDS_PER_SET_LIMITS.free;
  if (!isFinite(limit)) return true;
  const current = await getFlashcardCountInSet(setId, client);
  return current + requested <= limit;
};

export const recordFlashcardGeneration = async (
  userId,
  count = 1,
  client = supabase
) => {
  if (!userId || count <= 0) return;

  const { data } = await client
    .from('ai_usage')
    .select('flashcard_count')
    .eq('user_id', userId)
    .maybeSingle();

  if (data) {
    await client
      .from('ai_usage')
      .update({ flashcard_count: (data.flashcard_count || 0) + count })
      .eq('user_id', userId);
  } else {
    await client.from('ai_usage').insert({
      user_id: userId,
      flashcard_count: count,
    });
  }
};
