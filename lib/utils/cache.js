// lib/utils/cache.js
import { createBrowserSupabase } from '@/lib/supabase/browser';

const defaultClient = createBrowserSupabase();
import { SUMMARY_CACHE_TTL_MS } from './constants';

/**
 * Fetches the cached summary for a user, or null if missing/expired.
 * @param {string} userId
 * @param {import('@supabase/supabase-js').SupabaseClient} client
 */
export async function getCache(userId, client = defaultClient) {
  const { data, error } = await client
    .from('user_cache')
    .select('summary, updated_at, expires_at')
    .eq('user_id', userId)
    .single();

  if (error || !data) return null;

  // If expired, clear and return null
  if (data.expires_at && new Date(data.expires_at) < new Date()) {
    await clearCache(userId, client);
    return null;
  }

  return data.summary;
}

/**
 * Inserts or updates the user_cache row for this user.
 * @param {string} userId
 * @param {string} summary
 * @param {import('@supabase/supabase-js').SupabaseClient} client
 * @param {number} ttlMs
 */
export async function setCache(
  userId,
  summary,
  client = defaultClient,
  ttlMs = SUMMARY_CACHE_TTL_MS
) {
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();

  const { error } = await client
    .from('user_cache')
    .upsert(
      {
        user_id: userId,
        summary,
        updated_at: now,
        expires_at: expiresAt,
      },
    );

  if (error) console.error('setCache error:', error);
}

/**
 * Deletes the cached summary for a user.
 * @param {string} userId
 * @param {import('@supabase/supabase-js').SupabaseClient} client
 */
export async function clearCache(userId, client = defaultClient) {
  const { error } = await client
    .from('user_cache')
    .delete()
    .eq('user_id', userId);

  if (error) console.error('clearCache error:', error);
}
