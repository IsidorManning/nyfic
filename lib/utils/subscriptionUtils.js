import { supabase } from '@/lib/supabaseClient';

export const PLAN_LIMITS = {
  free: 5 * 1024 * 1024, // 5 MB
  pro: 50 * 1024 * 1024, // 50 MB example limit
};

export const getUserPlan = async (userId) => {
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

export const canUploadFile = async (userId, fileSize) => {
  const plan = await getUserPlan(userId);
  const limit = PLAN_LIMITS[plan] || PLAN_LIMITS.free;
  return fileSize <= limit;
};