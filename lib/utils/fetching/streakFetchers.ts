import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export const fetchStreakData = async (userId: string, client = supabase) => {
  if (!userId) return null;
  try {
    const { data, error } = await client.rpc('get_user_streak_summary', {
      p_user_id: userId,
    });
    if (error) throw error;
    return data ?? null;
  } catch (error) {
    console.error('Error fetching streak data:', error);
    return null;
  }
};
