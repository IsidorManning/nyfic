import { supabase } from '@/lib/supabaseClient';

export const uploadMaterialFile = async (userId, file) => {
  if (!userId || !file) return { error: 'Missing user or file' };
  const path = `${userId}/${Date.now()}_${file.name}`;
  const { error } = await supabase
    .storage
    .from('materials')
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });
  if (error) return { error };

  const { data } = supabase
    .storage
    .from('materials')
    .getPublicUrl(path);
  return { fileUrl: data.publicUrl, path };
};

export const insertMaterial = async (material) => {
  const { data, error } = await supabase
    .from('materials')
    .insert(material)
    .select()
    .maybeSingle();
  return { data, error };
};

export const fetchMaterials = async (userId, topicId) => {
  let query = supabase.from('materials')
    .select('*')
    .eq('user_id', userId);

  if (topicId) query = query.eq('topic_id', topicId);
  const { data, error } = await query.order('created_at', { ascending: false });
  return { data, error };
};

export const deleteMaterial = async (id, path) => {
  if (path) {
    await supabase.storage.from('materials').remove([path]);
  }
  const { error } = await supabase.from('materials').delete().eq('id', id);
  return { error };
};