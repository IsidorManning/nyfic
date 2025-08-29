"use client";

import { supabase } from '@/lib/supabaseClient';

// Upload a background file to the "session-backgrounds" storage bucket
export const uploadBackgroundFile = async (userId, file, client = supabase) => {
  if (!userId || !file) return { error: 'Missing user or file' };
  const path = `${userId}/${Date.now()}_${file.name}`;
  const bucket = client.storage.from('session-backgrounds');
  let { error } = await bucket.upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });

  if (error && error.message?.includes('Bucket not found')) {
    const { error: createError } = await client.storage.createBucket('session-backgrounds', {
      public: true,
    });
    if (createError && !createError.message?.includes('already exists')) {
      return { error: createError };
    }
    ({ error } = await bucket.upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    }));
  }

  if (error) return { error };

  const type = file.type.startsWith('video') ? 'video' : 'image';
  // We return only the storage path so callers can create signed URLs on demand
  return { path, type };
};

// Insert metadata for an uploaded background into the database
export const insertBackground = async (background, client = supabase) => {
  const { data, error } = await client
    .from('session_backgrounds')
    .insert(background)
    .select()
    .maybeSingle();
  return { data, error };
};

// Fetch all backgrounds for a user from the session_backgrounds table
export const getBackgroundUrl = async (path, client = supabase) => {
  if (!path) return { data: null, error: 'Missing path' };
  const { data, error } = await client.storage
    .from('session-backgrounds')
    .createSignedUrl(path, 60);
  return { data: data?.signedUrl, error };
};

export const fetchBackgrounds = async (userId, client = supabase) => {
  const { data, error } = await client
    .from('session_backgrounds')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) return { data: null, error };

  const withUrls = await Promise.all(
    (data || []).map(async (bg) => {
      const { data: signedUrl } = await getBackgroundUrl(bg.path, client);
      return { ...bg, src: signedUrl };
    })
  );

  return { data: withUrls, error: null };
};

// Delete a background file and its database record
export const deleteBackground = async (id, path, client = supabase) => {
  if (path) {
    await client.storage.from('session-backgrounds').remove([path]);
  }
  const { error } = await client.from('session_backgrounds').delete().eq('id', id);
  return { error };
};

const backgroundUtils = {
  uploadBackgroundFile,
  insertBackground,
  getBackgroundUrl,
  fetchBackgrounds,
  deleteBackground,
};

export default backgroundUtils;