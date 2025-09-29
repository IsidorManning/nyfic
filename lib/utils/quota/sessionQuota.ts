import { createBrowserSupabase } from '@/lib/supabase/browser';
import { getUserPlan } from '@/lib/utils/subscriptionUtils';
import { SESSION_DAILY_LIMITS } from '@/lib/utils/constants';
import { buildSessionQuery, executeCountQuery } from '@/lib/utils/fetching/sessionFetchers';

const supabase = createBrowserSupabase();

export const getSessionQuota = async (
  userId: string,
  client = supabase
): Promise<{ plan: string; limit: number; count: number; remaining: number }> => {
  if (!userId) return { plan: 'free', limit: SESSION_DAILY_LIMITS.free, count: 0, remaining: SESSION_DAILY_LIMITS.free };

  const plan = await getUserPlan(userId, client);
  const limit = SESSION_DAILY_LIMITS[plan as 'free' | 'pro'] ?? SESSION_DAILY_LIMITS.free;

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const query = buildSessionQuery(userId, { startDate: since }, client);
  const count = await executeCountQuery(query);
  const remaining = isFinite(limit) ? Math.max(limit - count, 0) : Infinity;

  return { plan, limit, count, remaining };
};

export const canStartSession = async (userId: string, client = supabase): Promise<boolean> => {
  const { limit, count } = await getSessionQuota(userId, client);
  if (!isFinite(limit)) return true;
  return count < limit;
};

