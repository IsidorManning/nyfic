import {
  PLAN_LIMITS,
  PLAN_TOTAL_LIMITS,
  TIMER_BACKGROUND_LIMITS,
} from '../constants';
import { getUserPlan, getTableCount } from '../subscriptionUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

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

export const getTimerBackgroundCount = async (userId, client = supabase) => {
  return getTableCount('session_backgrounds', userId, client);
};

export const canAddTimerBackground = async (userId, client = supabase) => {
  const plan = await getUserPlan(userId, client);
  const limit = TIMER_BACKGROUND_LIMITS[plan] ?? TIMER_BACKGROUND_LIMITS.free;
  if (!isFinite(limit)) return true;
  const count = await getTimerBackgroundCount(userId, client);
  return count < limit;
};
