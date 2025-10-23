import { createClient } from '@supabase/supabase-js';

export function createAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SERVICE_ROLE_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_SECRET;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL');
  }

  // Prefer service role; fall back to anon key to avoid hard failures.
  const key = serviceKey || anonKey;
  if (!key) {
    throw new Error('Missing SUPABASE keys (service role or anon)');
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
}
