import type { SupabaseClient } from '@supabase/supabase-js';
import { createBrowserSupabase } from '@/lib/supabase/browser';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

const supabase = createBrowserSupabase();
// Retrieve the user's current subscription plan. Defaults to 'free'.
export const getUserPlan = async (
  userId: string | null | undefined,
  client: GenericSupabaseClient = supabase
): Promise<string> => {
  if (!userId) return 'free';
  const { data, error } = await client
    .from('subscriptions')
    .select('plan')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    console.error('getUserPlan error:', error);
    return 'free';
  }
  return (data?.plan as string | null) || 'free';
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
