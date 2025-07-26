import { supabase } from '@/lib/supabaseClient';

export const PLAN_LIMITS = {
  free: 5 * 1024 * 1024, // 3 MB
  pro: 50 * 1024 * 1024, // 50 MB
};

export const PLAN_TOTAL_LIMITS = {
  free: 20 * 1024 * 1024, // 20 MB total
  pro: 500 * 1024 * 1024, // 500 MB total
};

export const getUserPlan = async (userId) => {
  console.log('Fetching user plan for:', userId);
  if (!userId) return 'free';
  const { data, error } = await supabase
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

export const getUserStorageUsage = async (userId) => {
  if (!userId) return 0;
  const { data, error } = await supabase.storage
    .from('materials')
    .list(userId);
  if (error || !Array.isArray(data)) return 0;
  return data.reduce((total, file) => total + (file?.metadata?.size || 0), 0);
};

export const canUploadFile = async (userId, file) => {
  const plan = await getUserPlan(userId);
  const perFileLimit = PLAN_LIMITS[plan] || PLAN_LIMITS.free;
  const totalLimit = PLAN_TOTAL_LIMITS[plan] || PLAN_TOTAL_LIMITS.free;
  const fileSize = typeof file === 'number' ? file : file?.size || 0;
  if (fileSize > perFileLimit) return false;
  const currentUsage = await getUserStorageUsage(userId);
  return currentUsage + fileSize <= totalLimit;
};