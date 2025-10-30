import type {
  PostgrestError,
  PostgrestResponse,
  PostgrestSingleResponse,
  SupabaseClient,
} from '@supabase/supabase-js';
import { createBrowserSupabase } from '@/lib/supabase/browser';

type GenericSupabaseClient = SupabaseClient<any, any, any>;
type MaterialRecord = Record<string, unknown>;
type MaterialFile = File | (Blob & { name?: string; type?: string });

const supabase = createBrowserSupabase();

type UploadMaterialSuccess = {
  fileUrl: string;
  path: string;
};

type UploadMaterialError = {
  error: unknown;
};

export const uploadMaterialFile = async (
  userId: string,
  file: MaterialFile | null | undefined,
  client: GenericSupabaseClient = supabase
): Promise<UploadMaterialSuccess | UploadMaterialError> => {
  if (!userId || !file || !file.name) return { error: 'Missing user or file' };
  const path = `${userId}/${Date.now()}_${file.name}`;
  const { error } = await client.storage.from('materials').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type ?? undefined,
  });
  if (error) return { error };

  const { data } = client.storage.from('materials').getPublicUrl(path);
  return { fileUrl: data.publicUrl, path };
};

export const insertMaterial = async (
  material: MaterialRecord,
  client: GenericSupabaseClient = supabase
): Promise<PostgrestSingleResponse<MaterialRecord | null>> => {
  return client.from('materials').insert(material).select().maybeSingle();
};

export const fetchMaterials = async (
  userId: string,
  topicId?: string,
  client: GenericSupabaseClient = supabase
): Promise<PostgrestResponse<MaterialRecord>> => {
  let query = client.from('materials').select('*').eq('user_id', userId);
  if (topicId) query = query.eq('topic_id', topicId);
  return query.order('created_at', { ascending: false });
};

export const deleteMaterial = async (
  id: string,
  path: string | null,
  client: GenericSupabaseClient = supabase
): Promise<{ error: PostgrestError | null }> => {
  if (path) {
    await client.storage.from('materials').remove([path]);
  }
  const { error } = await client.from('materials').delete().eq('id', id);
  return { error };
};
