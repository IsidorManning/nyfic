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

  const { data } = client.storage
    .from('session-backgrounds')
    .getPublicUrl(path);
  return { fileUrl: data.publicUrl, path };
};

// Fetch all backgrounds for a user by listing files in their folder
export const fetchBackgrounds = async (userId, client = supabase) => {
  const { data, error } = await client.storage
    .from('session-backgrounds')
    .list(userId, {
      sortBy: { column: 'created_at', order: 'desc' },
    });

  if (error) return { data: null, error };

  const backgrounds = (data || []).map((file) => {
    const path = `${userId}/${file.name}`;
    const { data: urlData } = client.storage
      .from('session-backgrounds')
      .getPublicUrl(path);
    const type = file.metadata?.mimetype?.startsWith('video') ? 'video' : 'image';
    return {
      id: path,
      path,
      src: urlData.publicUrl,
      type,
      created_at: file.created_at,
    };
  });

  return { data: backgrounds, error: null };
};

// Delete a background file from storage
export const deleteBackground = async (path, client = supabase) => {
  if (!path) return { error: 'Missing path' };
  const { error } = await client.storage
    .from('session-backgrounds')
    .remove([path]);
  return { error };
};

const backgroundUtils = {
  uploadBackgroundFile,
  fetchBackgrounds,
  deleteBackground,
};

export default backgroundUtils;