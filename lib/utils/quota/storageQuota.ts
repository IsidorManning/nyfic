import {
  PLAN_LIMITS,
  PLAN_TOTAL_LIMITS,
  TIMER_BACKGROUND_LIMITS,
} from '../constants';
import { getUserPlan, getTableCount } from '../subscriptionUtils';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createBrowserSupabase } from '@/lib/supabase/browser';

type GenericSupabaseClient = SupabaseClient<any, any, any>;
type UserIdentifier = string | null | undefined;
type PlanKey = keyof typeof PLAN_LIMITS;
type UploadCandidate = File | Blob | { size?: number | null } | number | null | undefined;

const supabase: GenericSupabaseClient = createBrowserSupabase();
const DEFAULT_PLAN: PlanKey = 'free';

const isPlanKey = (plan: string): plan is PlanKey =>
  Object.prototype.hasOwnProperty.call(PLAN_LIMITS, plan);

const resolvePlan = (plan: string): PlanKey => (isPlanKey(plan) ? plan : DEFAULT_PLAN);

const resolveFileSize = (file: UploadCandidate): number => {
  if (typeof file === 'number') return file;
  if (!file) return 0;
  const maybeSize = (file as { size?: number | null }).size;
  return typeof maybeSize === 'number' && Number.isFinite(maybeSize) ? maybeSize : 0;
};

export const getUserStorageUsage = async (
  userId: UserIdentifier,
  client: GenericSupabaseClient = supabase,
): Promise<number> => {
  if (!userId) return 0;
  const { data, error } = await client.storage.from('materials').list(userId);
  if (error || !Array.isArray(data)) return 0;
  return data.reduce((total, file) => total + (file?.metadata?.size ?? 0), 0);
};

export const canUploadFile = async (
  userId: UserIdentifier,
  file: UploadCandidate,
  client: GenericSupabaseClient = supabase,
): Promise<boolean> => {
  const planKey = resolvePlan(await getUserPlan(userId, client));
  const perFileLimit = PLAN_LIMITS[planKey];
  const totalLimit = PLAN_TOTAL_LIMITS[planKey];
  const fileSize = resolveFileSize(file);
  if (fileSize > perFileLimit) return false;
  const currentUsage = await getUserStorageUsage(userId, client);
  return currentUsage + fileSize <= totalLimit;
};

const getTimerBackgroundCount = async (
  userId: UserIdentifier,
  client: GenericSupabaseClient = supabase,
): Promise<number> => getTableCount('session_backgrounds', userId, client);

export const canAddTimerBackground = async (
  userId: UserIdentifier,
  client: GenericSupabaseClient = supabase,
): Promise<boolean> => {
  const planKey = resolvePlan(await getUserPlan(userId, client));
  const limit = TIMER_BACKGROUND_LIMITS[planKey];
  if (!isFinite(limit)) return true;
  const count = await getTimerBackgroundCount(userId, client);
  return count < limit;
};
