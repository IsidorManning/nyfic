import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export function createAdminSupabase(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SERVICE_ROLE_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_SECRET;

  if (!url) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL');
  }
  if (!serviceKey) {
    throw new Error('Missing Supabase service-role key (set SUPABASE_SERVICE_ROLE_KEY or SERVICE_ROLE_SECRET)');
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
}
