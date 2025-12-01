import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export async function fetchOrCreateSettings(userId: string) {
  const { data, error } = await supabase
    .from('user_settings')
    .select('theme_preference, ai_data_consent, timezone, badges, quick_start_autostart, sessions_topic_sort')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    if ((error as any).code === 'PGRST116') {
      const defaultTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const { error: insertError } = await supabase.from('user_settings').insert([
        {
          user_id: userId,
          theme_preference: 'dark',
          ai_data_consent: false,
          timezone: defaultTz,
          badges: [],
          quick_start_autostart: true,
          sessions_topic_sort: { field: 'updated_at', direction: 'desc' },
        },
      ]);
      if (insertError) return { data: null, error: insertError };
      return {
        data: {
          theme_preference: 'dark',
          ai_data_consent: false,
          timezone: defaultTz,
          badges: [],
          quick_start_autostart: true,
          sessions_topic_sort: { field: 'updated_at', direction: 'desc' },
        },
        error: null,
      };
    }
    return { data: null, error };
  }
  return { data, error: null };
}

export async function upsertAiConsent(userId: string, consent: boolean) {
  return supabase.from('user_settings').upsert(
    { user_id: userId, ai_data_consent: consent },
    { onConflict: 'user_id', ignoreDuplicates: false }
  );
}

export async function fetchUserPlan(userId: string) {
  return supabase.from('subscriptions').select('plan').eq('user_id', userId).single();
}

export async function fetchUserRole(userId: string) {
  return supabase.from('user_roles').select('role').eq('user_id', userId).single();
}

export async function updateUserProfile(username: string) {
  return supabase.auth.updateUser({ data: { username, full_name: username } });
}

export async function updateUserEmail(email: string) {
  return supabase.auth.updateUser(
    { email },
    { emailRedirectTo: `${window.location.origin}/auth/callback` }
  );
}

export async function updateUserPassword(password: string) {
  return supabase.auth.updateUser({ password });
}

export async function deleteUserAccount() {
  return supabase.rpc('delete_user');
}
