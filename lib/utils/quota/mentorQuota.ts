import {
  MENTOR_LIMITS,
  MENTOR_INSIGHT_LIMITS,
} from '../constants';
import { getUserPlan, fetchUserTimezone } from '../subscriptionUtils';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

dayjs.extend(utc);
dayjs.extend(timezone);

export const getRecentMentorMessageCount = async (
  userId,
  days,
  client = supabase
) => {
  if (!userId) return 0;
  const tz = await fetchUserTimezone(userId, client);
  const now = dayjs().tz(tz);
  let start;
  if (days === 1) {
    start = now.startOf('day');
  } else if (days >= 7) {
    start = now.startOf('week');
  } else {
    start = now.startOf('day').subtract(days - 1, 'day');
  }
  const { count } = await client
    .from('ai_messages')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', start.utc().toISOString());
  return count || 0;
};

export const canSendMentorMessage = async (userId, client = supabase) => {
  const plan = await getUserPlan(userId, client);
  const { days, limit } = MENTOR_LIMITS[plan] || MENTOR_LIMITS.free;
  if (!isFinite(limit)) return true;
  const count = await getRecentMentorMessageCount(userId, days, client);
  return count < limit;
};

export const getDailyMentorInsightCount = async (
  userId,
  client = supabase
) => {
  if (!userId) return 0;
  const tz = await fetchUserTimezone(userId, client);
  const { data } = await client
    .from('ai_usage')
    .select('insight_count, last_insight_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (!data) return 0;
  const start = dayjs().tz(tz).startOf('day');
  const last = data.last_insight_at ? dayjs(data.last_insight_at).tz(tz) : null;
  if (!last || last.isBefore(start)) return 0;
  return data.insight_count || 0;
};

export const canUseMentorInsight = async (userId, client = supabase) => {
  const plan = await getUserPlan(userId, client);
  const limit = MENTOR_INSIGHT_LIMITS[plan] ?? MENTOR_INSIGHT_LIMITS.free;
  if (!isFinite(limit)) return true;
  const count = await getDailyMentorInsightCount(userId, client);
  return count < limit;
};

export const recordMentorMessage = async (
  userId,
  message = '',
  response = '',
  conversationId = null,
  isNewConversation = false,
  isInsight = false,
  client = supabase
) => {
  if (!userId) return;

  await client.from('ai_messages').insert({
    user_id: userId,
    message,
    response,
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
    .select('message_count, conversation_count, insight_count, last_insight_at')
    .eq('user_id', userId)
    .maybeSingle();

  const tz = await fetchUserTimezone(userId, client);
  const start = dayjs().tz(tz).startOf('day');
  const last = data?.last_insight_at ? dayjs(data.last_insight_at).tz(tz) : null;
  const resetInsight = !last || last.isBefore(start);

  const newInsightCount = isInsight
    ? (resetInsight ? 1 : (data?.insight_count || 0) + 1)
    : resetInsight
      ? 0
      : data?.insight_count || 0;

  const updates = {
    message_count: (data?.message_count || 0) + 1,
    conversation_count: (data?.conversation_count || 0) + (isNewConversation ? 1 : 0),
    insight_count: newInsightCount,
    last_insight_at: isInsight ? new Date().toISOString() : data?.last_insight_at,
  };

  if (data) {
    await client.from('ai_usage').update(updates).eq('user_id', userId);
  } else {
    await client.from('ai_usage').insert({ user_id: userId, ...updates });
  }
};

export const recordMentorInsight = async (userId, client = supabase) => {
  if (!userId) return;
  await client.from('mentor_insights').insert({ user_id: userId });
};

export const getMentorMessageUsage = async (userId, client = supabase) => {
  const plan = await getUserPlan(userId, client);
  const { days, limit } = MENTOR_LIMITS[plan] || MENTOR_LIMITS.free;
  let conversation_count = 0;
  let message_count = 0;
  if (userId) {
    const { data } = await client
      .from('ai_usage')
      .select('conversation_count')
      .eq('user_id', userId)
      .maybeSingle();
    conversation_count = data?.conversation_count || 0;
    message_count = await getRecentMentorMessageCount(userId, days, client);
  }
  return { message_count, conversation_count, limit, days };
};

export const getMentorInsightUsage = async (userId, client = supabase) => {
  const plan = await getUserPlan(userId, client);
  const limit = MENTOR_INSIGHT_LIMITS[plan] ?? MENTOR_INSIGHT_LIMITS.free;
  const insight_count = await getDailyMentorInsightCount(userId, client);
  return { insight_count, limit };
};
