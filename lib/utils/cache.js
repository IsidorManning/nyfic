// lib/utils/cache.js
import { supabase } from '@/lib/supabaseClient';

// Default TTL (e.g. 7 days)
const DEFAULT_TTL_MS = 1000 * 60 * 60 * 24 * 7;

export async function getCache(userId) {
  const { data, error } = await supabase
    .from('user_cache')
    .select('summary, updated_at, expires_at')
    .eq('user_id', userId)
    .single();

  if (error || !data) return null;

  // If you’re using expires_at:
  if (data.expires_at && new Date(data.expires_at) < new Date()) {
    await clearCache(userId);
    return null;
  }
  return data.summary;
}

export async function setCache(userId, summary, ttlMs = DEFAULT_TTL_MS) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs);

  const { error } = await supabase
    .from('user_cache')
    .upsert(
      { user_id: userId, summary, updated_at: now.toISOString(), expires_at: expiresAt.toISOString() },
      { onConflict: 'user_id' }
    );

  if (error) console.error('setCache error:', error);
}

export async function clearCache(userId) {
  const { error } = await supabase
    .from('user_cache')
    .delete()
    .eq('user_id', userId);

  if (error) console.error('clearCache error:', error);
}
