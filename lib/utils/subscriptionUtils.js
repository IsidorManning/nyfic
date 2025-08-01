import { supabase } from '@/lib/supabaseClient';
import {
  PLAN_LIMITS,
  PLAN_TOTAL_LIMITS,
  TOPIC_LIMITS,
  FLASHCARD_MONTHLY_LIMITS,
  MENTOR_LIMITS,
} from './constants';

/**
 * This module centralizes quota checks for the free and pro plans.
 * Rather than storing counters that reset on a fixed schedule we
 * query the underlying tables for the relevant time period. As data
 * falls out of the window the user automatically regains quota.
 */


export const getUserPlan = async (userId, client = supabase) => {
  if (!userId) return 'free';
  const { data, error } = await client
    .from('subscriptions')
    .select('plan')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    console.error('getUserPlan error:', error);
    return 'free';
  }
  return data?.plan || 'free';
};

export const getUserStorageUsage = async (userId, client = supabase) => {
  if (!userId) return 0;
  const { data, error } = await client.storage
    .from('materials')
    .list(userId);
  if (error || !Array.isArray(data)) return 0;
  return data.reduce((total, file) => total + (file?.metadata?.size || 0), 0);
};

export const canUploadFile = async (userId, file, client = supabase) => {
  const plan = await getUserPlan(userId, client);
  const perFileLimit = PLAN_LIMITS[plan] || PLAN_LIMITS.free;
  const totalLimit = PLAN_TOTAL_LIMITS[plan] || PLAN_TOTAL_LIMITS.free;
  const fileSize = typeof file === 'number' ? file : file?.size || 0;
  if (fileSize > perFileLimit) return false;
  const currentUsage = await getUserStorageUsage(userId, client);
  return currentUsage + fileSize <= totalLimit;
};

export const getTopicCount = async (userId, client = supabase) => {
  if (!userId) return 0;
  const { count } = await client
    .from('topics')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId);
  return count || 0;
};

export const canAddTopic = async (userId, client = supabase) => {
  const plan = await getUserPlan(userId, client);
  const limit = TOPIC_LIMITS[plan] ?? TOPIC_LIMITS.free;
  if (!isFinite(limit)) return true;
  const count = await getTopicCount(userId, client);
  return count < limit;
};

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

export const getRecentMentorMessageCount = async (
  userId,
  days,
  client = supabase
) => {
  if (!userId) return 0;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const { count } = await client
    .from('ai_messages')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', since.toISOString());
  return count || 0;
};

export const canSendMentorMessage = async (userId, client = supabase) => {
  const plan = await getUserPlan(userId, client);
  const { days, limit } = MENTOR_LIMITS[plan] || MENTOR_LIMITS.free;
  if (!isFinite(limit)) return true;
  const count = await getRecentMentorMessageCount(userId, days, client);
  return count < limit;
};

export const recordMentorMessage = async (
  userId,
  message = '',
  conversationId = null,
  isNewConversation = false,
  client = supabase
) => {
  if (!userId) return;

  // Store the message text for analytics
  await client.from('ai_messages').insert({
    user_id: userId,
    message,
    conversation_id: conversationId,
  });

  if (conversationId && !isNewConversation) {
    const { data: conv } = await client
      .from('ai_conversations')
      .select('length')
      .eq('id', conversationId)
      .maybeSingle();
    if (conv) {
      await client
        .from('ai_conversations')
        .update({ length: conv.length + 1 })
        .eq('id', conversationId);
    }
  }

  const { data } = await client
    .from('ai_usage')
    .select('message_count, conversation_count')
    .eq('user_id', userId)
    .maybeSingle();

  if (data) {
    await client
      .from('ai_usage')
      .update({
        message_count: data.message_count + 1,
        conversation_count: data.conversation_count + (isNewConversation ? 1 : 0),
      })
      .eq('user_id', userId);
  } else {
    await client.from('ai_usage').insert({
      user_id: userId,
      message_count: 1,
      conversation_count: isNewConversation ? 1 : 0,
    });
  }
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

export const getMentorMessageUsage = async (userId, client = supabase) => {
  const plan = await getUserPlan(userId, client);
  const { days, limit } = MENTOR_LIMITS[plan] || MENTOR_LIMITS.free;
  let message_count = 0;
  let conversation_count = 0;
  if (userId) {
    const { data } = await client
      .from('ai_usage')
      .select('message_count, conversation_count')
      .eq('user_id', userId)
      .maybeSingle();
    message_count = data?.message_count || 0;
    conversation_count = data?.conversation_count || 0;
  }
  return { message_count, conversation_count, limit, days };
};