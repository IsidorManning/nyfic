import { TOPIC_LIMITS } from '../constants';
import { getUserPlan, getTableCount } from '../subscriptionUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export const getTopicCount = async (userId, client = supabase) => {
  return getTableCount('topics', userId, client);
};

export const canAddTopic = async (userId, client = supabase) => {
  const plan = await getUserPlan(userId, client);
  const limit = TOPIC_LIMITS[plan] ?? TOPIC_LIMITS.free;
  if (!isFinite(limit)) return true;
  const count = await getTopicCount(userId, client);
  return count < limit;
};

export const getTopicQuota = async (userId, client = supabase) => {
  const plan = await getUserPlan(userId, client);
  const limit = TOPIC_LIMITS[plan] ?? TOPIC_LIMITS.free;
  const count = await getTopicCount(userId, client);
  const remaining = isFinite(limit) ? Math.max(limit - count, 0) : Infinity;
  return { plan, limit, count, remaining };
};