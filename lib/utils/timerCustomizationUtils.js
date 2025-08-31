"use client";

import { supabase } from '@/lib/supabaseClient';

// Upload a background file to the "session-backgrounds" storage bucket
export const uploadTimerBackgroundFile = async (userId, file, client = supabase) => {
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
export const insertTimerBackground = async (background, client = supabase) => {
  const { data, error } = await client
    .from('session_backgrounds')
    .insert(background)
    .select()
    .maybeSingle();
  return { data, error };
};

// Get a signed URL for a stored background path
export const getTimerBackgroundUrl = async (path, client = supabase) => {
  if (!path) return { data: null, error: 'Missing path' };
  const { data, error } = await client.storage
    .from('session-backgrounds')
    .createSignedUrl(path, 60);
  return { data: data?.signedUrl, error };
};

// Fetch all backgrounds for a specific user
export const fetchTimerBackgrounds = async (userId, client = supabase) => {
  const { data, error } = await client
    .from('session_backgrounds')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) return { data: null, error };

  const withUrls = await Promise.all(
    (data || []).map(async (bg) => {
      const { data: signedUrl } = await getTimerBackgroundUrl(bg.path, client);
      return { ...bg, src: signedUrl };
    })
  );

  return { data: withUrls, error: null };
};

// Fetch backgrounds that are marked as default and visible to all users
export const fetchDefaultTimerBackgrounds = async (client = supabase) => {
  const { data, error } = await client
    .from('session_backgrounds')
    .select('*')
    .eq('is_default', true)
    .order('created_at', { ascending: false });

  if (error) return { data: null, error };

  const withUrls = await Promise.all(
    (data || []).map(async (bg) => {
      const { data: signedUrl } = await getTimerBackgroundUrl(bg.path, client);
      return { ...bg, src: signedUrl };
    })
  );

  return { data: withUrls, error: null };
};

// Delete a background file and its database record
export const deleteTimerBackground = async (id, path, client = supabase) => {
  if (path) {
    await client.storage.from('session-backgrounds').remove([path]);
  }
  const { error } = await client.from('session_backgrounds').delete().eq('id', id);
  return { error };
};

const timerCustomizationUtils = {
  uploadTimerBackgroundFile,
  insertTimerBackground,
  getTimerBackgroundUrl,
  fetchTimerBackgrounds,
  fetchDefaultTimerBackgrounds,
  deleteTimerBackground,
};

export default timerCustomizationUtils;