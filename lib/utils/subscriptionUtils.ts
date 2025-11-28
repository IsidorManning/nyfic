import type { SupabaseClient } from '@supabase/supabase-js';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { TIMER_BACKGROUND_LIMITS } from "@/lib/utils/constants";

type GenericSupabaseClient = SupabaseClient<any, any, any>;
export type PlanKey = keyof typeof TIMER_BACKGROUND_LIMITS;

const supabase = createBrowserSupabase();
const PLAN_CACHE_TTL = 5 * 60 * 1000;
const planCache = new Map<string, { plan: PlanKey; timestamp: number }>();

const readPlanCache = (userId: string) => {
  const record = planCache.get(userId);
  if (!record) return null;
  if (Date.now() - record.timestamp > PLAN_CACHE_TTL) {
    planCache.delete(userId);
    return null;
  }
  return record.plan;
};

const writePlanCache = (userId: string, plan: PlanKey) => {
  planCache.set(userId, { plan, timestamp: Date.now() });
};

// Retrieve the user's current subscription plan. Defaults to 'free'.
export const getUserPlan = async (
  userId: string | null | undefined,
  client: GenericSupabaseClient = supabase
): Promise<PlanKey> => {
  if (!userId) return 'free';
  const cached = readPlanCache(userId);
  if (cached) return cached;
  const { data, error } = await client
    .from('subscriptions')
    .select('plan')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    console.error('getUserPlan error:', error);
    return 'free';
  }
  const plan = (data?.plan as PlanKey | null) || 'free';
  writePlanCache(userId, plan);
  return plan;
};

// Retrieve the user's preferred timezone. Defaults to UTC if unavailable.
export const fetchUserTimezone = async (
  userId: string | null | undefined,
  client: GenericSupabaseClient = supabase
): Promise<string> => {
  if (!userId) return 'UTC';
  const { data } = await client
    .from('user_settings')
    .select('timezone')
    .eq('user_id', userId)
    .maybeSingle();
  return (data?.timezone as string | null) || 'UTC';
};

// Generic utility to count rows in a table for a given user.
export const getTableCount = async (
  tableName: string,
  userId: string | null | undefined,
  client: GenericSupabaseClient = supabase
): Promise<number> => {
  if (!userId) return 0;
  const { count } = await client
    .from(tableName)
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId);
  return count || 0;
};
