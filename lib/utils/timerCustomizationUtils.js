import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();
/**
 * Background file helpers
 */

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

/**
 * Timer customization setting persistence
 */

export async function persistTimerBackground(userId, bg) {
  if (!userId) return;
  await supabase.from('session_settings').upsert(
    {
      user_id: userId,
      background_type: bg?.type ?? null,
      background_src: bg?.path ?? bg?.src ?? null,
    },
    { onConflict: 'user_id' }
  );
}

export async function persistTimerFontColor(userId, color) {
  if (!userId) return;
  await supabase
    .from('session_settings')
    .upsert({ user_id: userId, timer_font_color: color }, { onConflict: 'user_id' });
}

export async function persistTimerBgColor(userId, color) {
  if (!userId) return;
  await supabase
    .from('session_settings')
    .upsert({ user_id: userId, timer_bg_color: color }, { onConflict: 'user_id' });
}

export async function persistTimerBgOpacity(userId, opacity) {
  if (!userId) return;
  await supabase
    .from('session_settings')
    .upsert({ user_id: userId, timer_bg_opacity: opacity }, { onConflict: 'user_id' });
}

export async function persistTimerBgRadius(userId, radius) {
  if (!userId) return;
  await supabase
    .from('session_settings')
    .upsert({ user_id: userId, timer_bg_radius: radius }, { onConflict: 'user_id' });
}

export async function persistTimerBgEnabled(userId, enabled) {
  if (!userId) return;
  await supabase
    .from('session_settings')
    .upsert({ user_id: userId, timer_bg_enabled: enabled }, { onConflict: 'user_id' });
}

export async function persistTimerSoundVolume(userId, volume) {
  if (!userId) return;
  await supabase
    .from('session_settings')
    .upsert({ user_id: userId, timer_sound_volume: volume }, { onConflict: 'user_id' });
}

export async function persistTimerSoundMuted(userId, muted) {
  if (!userId) return;
  await supabase
    .from('session_settings')
    .upsert({ user_id: userId, timer_sound_muted: muted }, { onConflict: 'user_id' });
}

export async function persistTimerSoundPack(userId, pack) {
  if (!userId) return;
  await supabase
    .from('session_settings')
    .upsert({ user_id: userId, timer_sound_pack: pack }, { onConflict: 'user_id' });
}

export async function persistTimerSoundOverrides(userId, overrides) {
  if (!userId) return;
  await supabase
    .from('session_settings')
    .upsert({ user_id: userId, timer_sound_overrides: overrides }, { onConflict: 'user_id' });
}

export async function fetchTimerCustomizationSettings(userId, client = supabase) {
  if (!userId) return { data: null, error: null };
  const { data, error } = await client
    .from('session_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  return { data, error };
}

export async function resetTimerCustomizationSettings(userId) {
  if (!userId) return;
  await supabase.from('session_settings').upsert(
    {
      user_id: userId,
      background_type: null,
      background_src: null,
      timer_font_color: '#FFFFFF',
      timer_bg_color: null,
      timer_bg_opacity: 0,
      timer_bg_radius: 0,
      timer_bg_enabled: false,
      timer_sound_volume: 0.7,
      timer_sound_muted: false,
      timer_sound_pack: 'default',
      timer_sound_overrides: {},
    },
    { onConflict: 'user_id' }
  );
}
