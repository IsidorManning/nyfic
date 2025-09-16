import { encrypt, decrypt } from '@/lib/utils/crypto';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

// --- Credential helpers ----------------------------------------------------

// Upsert an encrypted Notion access token and associated workspace metadata
// for the given user. Also initializes status tracking fields used for
// incremental sync and token health.
export const saveNotionCredentials = async (userId, token, workspaceMeta = {}, client = supabase) => {
  const { id: workspace_id, name: workspace_name, bot_id, scope } = workspaceMeta;
  const encrypted = encrypt(token);
  const scopes = scope ? scope.split(' ') : undefined;
  const { data, error } = await client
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
    .single();
  return { data, error };
};

// Fetch the first stored credential for a user and decrypt the token before
// returning it. Multi-workspace support could expand this in the future.
export const getNotionCredentials = async (userId, client = supabase) => {
  const { data, error } = await client
    .from('notion_credentials')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (data) {
    data.access_token = decrypt(data.access_token);
  }
  return { data, error };
};

// Update status fields like last_success_at or disabled flag for a credential.
export const updateCredentialStatus = async (id, fields, client = supabase) => {
  const { error } = await client
    .from('notion_credentials')
    .update(fields)
    .eq('id', id);
  return { error };
};

// Remove all Notion credentials for a user, effectively disconnecting all
// workspaces.
export const deleteNotionCredentials = async (userId, client = supabase) => {
  const { error } = await client
    .from('notion_credentials')
    .delete()
    .eq('user_id', userId);
  return { error };
};

// --- Mapping helpers -------------------------------------------------------

// Insert a new mapping defining which Notion properties correspond to flashcard
// front/back content.
export const saveMapping = async (userId, mapping, client = supabase) => {
  const { data, error } = await client
    .from('notion_mappings')
    .insert({ user_id: userId, ...mapping })
    .select()
    .single();
  return { data, error };
};

// Retrieve all mappings belonging to a user.
export const getMappings = async (userId, client = supabase) => {
  const { data, error } = await client
    .from('notion_mappings')
    .select('*')
    .eq('user_id', userId);
  return { data, error };
};

// Delete a mapping by its ID, ensuring the user owns it.
export const deleteMapping = async (userId, mappingId, client = supabase) => {
  const { error } = await client
    .from('notion_mappings')
    .delete()
    .eq('user_id', userId)
    .eq('id', mappingId);
  return { error };
};