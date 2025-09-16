import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export const uploadMaterialFile = async (userId, file, client = supabase) => {
  if (!userId || !file) return { error: 'Missing user or file' };
  const path = `${userId}/${Date.now()}_${file.name}`;
  const { error } = await client
    .storage
    .from('materials')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });
  if (error) return { error };

  const { data } = client
    .storage
    .from('materials')
    .getPublicUrl(path);
  return { fileUrl: data.publicUrl, path };
};

export const insertMaterial = async (material, client = supabase) => {
  const { data, error } = await client
    .from('materials')
    .insert(material)
    .select()
    .maybeSingle();
  return { data, error };
};

export const fetchMaterials = async (userId, topicId, client = supabase) => {
  let query = client.from('materials')
    .select('*')
    .eq('user_id', userId);

  if (topicId) query = query.eq('topic_id', topicId);
  const { data, error } = await query.order('created_at', { ascending: false });
  return { data, error };
};

export const deleteMaterial = async (id, path, client = supabase) => {
  if (path) {
    await client.storage.from('materials').remove([path]);
  }
  const { error } = await client.from('materials').delete().eq('id', id);
  return { error };
};