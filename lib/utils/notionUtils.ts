import type {
  PostgrestError,
  PostgrestResponse,
  PostgrestSingleResponse,
  SupabaseClient,
} from '@supabase/supabase-js';
import { encrypt, decrypt } from '@/lib/utils/crypto';
import { createBrowserSupabase } from '@/lib/supabase/browser';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

type WorkspaceMeta = {
  id?: string | null | undefined;
  name?: string | null | undefined;
  bot_id?: string | null | undefined;
  scope?: string | null | undefined;
};

type NotionCredential = {
  id: string;
  user_id: string;
  workspace_id: string | null;
  workspace_name: string | null;
  bot_id: string | null;
  scopes: string[] | null;
  access_token: string;
  last_success_at: string | null;
  last_error: string | null;
  disabled: boolean;
};

const supabase = createBrowserSupabase();

export const saveNotionCredentials = async (
  userId: string,
  token: string,
  workspaceMeta: WorkspaceMeta = {},
  client: GenericSupabaseClient = supabase
): Promise<PostgrestSingleResponse<NotionCredential>> => {
  const { id: workspace_id, name: workspace_name, bot_id, scope } = workspaceMeta;
  const encrypted = encrypt(token);
  const scopes = scope ? scope.split(' ') : undefined;
  return client
    .from('notion_credentials')
    .upsert(
      {
        user_id: userId,
        workspace_id,
        workspace_name,
        bot_id,
        scopes,
        access_token: encrypted,
        last_success_at: new Date().toISOString(),
        last_error: null,
        disabled: false,
      },
      { onConflict: 'user_id,workspace_id' }
    )
    .select()
    .single<NotionCredential>();
};

export const getNotionCredentials = async (
  userId: string,
  client: GenericSupabaseClient = supabase
): Promise<PostgrestSingleResponse<NotionCredential | null>> => {
  const response = await client
    .from('notion_credentials')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle<NotionCredential>();
  if (response.data) {
    response.data.access_token = decrypt(response.data.access_token);
  }
  return response;
};

export const updateCredentialStatus = async (
  id: string,
  fields: Record<string, unknown>,
  client: GenericSupabaseClient = supabase
): Promise<{ error: PostgrestError | null }> => {
  const { error } = await client.from('notion_credentials').update(fields).eq('id', id);
  return { error };
};

export const deleteNotionCredentials = async (
  userId: string,
  client: GenericSupabaseClient = supabase
): Promise<{ error: PostgrestError | null }> => {
  const { error } = await client.from('notion_credentials').delete().eq('user_id', userId);
  return { error };
};

export const saveMapping = async (
  userId: string,
  mapping: Record<string, unknown>,
  client: GenericSupabaseClient = supabase
): Promise<PostgrestSingleResponse<Record<string, unknown>>> => {
  return client
    .from('notion_mappings')
    .insert({ user_id: userId, ...mapping })
    .select()
    .single();
};

export const getMappings = async (
  userId: string,
  client: GenericSupabaseClient = supabase
): Promise<PostgrestResponse<Record<string, unknown>>> => {
  return client
    .from('notion_mappings')
    .select('*')
    .eq('user_id', userId);
};

export const deleteMapping = async (
  userId: string,
  mappingId: string,
  client: GenericSupabaseClient = supabase
): Promise<{ error: PostgrestError | null }> => {
  const { error } = await client
    .from('notion_mappings')
    .delete()
    .eq('user_id', userId)
    .eq('id', mappingId);
  return { error };
};
