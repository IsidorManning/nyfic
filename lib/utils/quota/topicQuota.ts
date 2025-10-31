import { TOPIC_LIMITS } from '../constants';
import { getUserPlan, getTableCount } from '../subscriptionUtils';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createBrowserSupabase } from '@/lib/supabase/browser';

type GenericSupabaseClient = SupabaseClient<any, any, any>;
type UserIdentifier = string | null | undefined;
type PlanKey = keyof typeof TOPIC_LIMITS;

const supabase: GenericSupabaseClient = createBrowserSupabase();
const DEFAULT_PLAN: PlanKey = 'free';

const isPlanKey = (plan: string): plan is PlanKey =>
  Object.prototype.hasOwnProperty.call(TOPIC_LIMITS, plan);

const resolvePlan = (plan: string): PlanKey => (isPlanKey(plan) ? plan : DEFAULT_PLAN);

const getTopicCount = async (
  userId: UserIdentifier,
  client: GenericSupabaseClient = supabase,
): Promise<number> => getTableCount('topics', userId, client);

export const canAddTopic = async (
  userId: UserIdentifier,
  client: GenericSupabaseClient = supabase,
): Promise<boolean> => {
  const planKey = resolvePlan(await getUserPlan(userId, client));
  const limit = TOPIC_LIMITS[planKey];
  if (!isFinite(limit)) return true;
  const count = await getTopicCount(userId, client);
  return count < limit;
};

export const getTopicQuota = async (
  userId: UserIdentifier,
  client: GenericSupabaseClient = supabase,
) => {
  const plan = await getUserPlan(userId, client);
  const planKey = resolvePlan(plan);
  const limit = TOPIC_LIMITS[planKey];
  const count = await getTopicCount(userId, client);
  const remaining = isFinite(limit) ? Math.max(limit - count, 0) : Infinity;
  return { plan, limit, count, remaining };
};
