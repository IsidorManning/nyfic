import type { SupabaseClient } from '@supabase/supabase-js';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { SUMMARY_CACHE_TTL_MS } from './constants';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

const defaultClient = createBrowserSupabase();

type CacheRow = {
  summary: string | null;
  updated_at: string | null;
  expires_at: string | null;
};

export async function getCache(
  userId: string,
  client: GenericSupabaseClient = defaultClient
): Promise<string | null> {
  const { data, error } = await client
    .from('user_cache')
    .select('summary, updated_at, expires_at')
    .eq('user_id', userId)
    .single<CacheRow>();

  if (error || !data) return null;

  if (data.expires_at && new Date(data.expires_at) < new Date()) {
    await clearCache(userId, client);
    return null;
  }

  return data.summary;
}

export async function setCache(
  userId: string,
  summary: string,
  client: GenericSupabaseClient = defaultClient,
  ttlMs = SUMMARY_CACHE_TTL_MS
): Promise<void> {
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();

  const { error } = await client
    .from('user_cache')
    .upsert({
      user_id: userId,
      summary,
      updated_at: now,
      expires_at: expiresAt,
    });

  if (error) console.error('setCache error:', error);
}

export async function clearCache(
  userId: string,
  client: GenericSupabaseClient = defaultClient
): Promise<void> {
  const { error } = await client.from('user_cache').delete().eq('user_id', userId);
  if (error) console.error('clearCache error:', error);
}
