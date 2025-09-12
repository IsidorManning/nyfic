import { supabase } from '@/lib/supabaseClient';
import { TOPIC_LIMITS } from '../constants';
import { getUserPlan, getTableCount } from '../subscriptionUtils';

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
