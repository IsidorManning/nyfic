"use server"
/**
 * Server-side utilities for generating, storing and updating text embeddings
 * for user content. This module interacts with the OpenAI API and Supabase to
 * persist vectors. It lives under `lib/server` to ensure the API key is never
 * bundled in the client.
 */
import OpenAI from 'openai';
import {
  sessionToText,
  topicToText,
  goalToText,
  materialToText
} from './embeddingHelpers';
import { createBrowserSupabase } from '@/lib/supabase/browser';


// Instantiate OpenAI client using secret API key.
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const resolveClient = async (client) => client ?? await createServerSupabase();

/**
 * Generate embedding vectors for one or more pieces of text.
 *
 * @param {string} userId - ID of the user owning the data
 * @param {Array<string|{content:string,metadata?:object}>} data - Text or
 *   objects with `content` to embed. Optional metadata is passed through to the
 *   resulting embedding rows.
 * @returns {Promise<Array<object>>} Array of embedding row objects ready for
 *   insertion into Supabase
 */
export const generateEmbeddings = async (userId, data = []) => {
  if (!userId || !Array.isArray(data) || data.length === 0) return [];
  try {
    const inputs = data.map((d) => (typeof d === 'string' ? d : d.content));
    const res = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: inputs,
      user: userId,
    });
    return res.data.map((e, idx) => ({
      user_id: userId,
      content: inputs[idx],
      embedding: e.embedding,
      metadata: typeof data[idx] === 'object' ? data[idx].metadata || null : null,
    }));
  } catch (error) {
    console.error('generateEmbeddings error:', error);
    return [];
  }
};

/**
 * Persist an array of embedding rows into the `user_embeddings` table.
 *
 * @param {Array<object>} entries - Rows returned from `generateEmbeddings`
 * @param {import('@supabase/supabase-js').SupabaseClient} client - Supabase
 *   client instance used for the insert
 */
export const storeEmbeddings = async (entries = [], client) => {
  const supabase = await resolveClient(client);
  if (!Array.isArray(entries) || entries.length === 0) return;
  const { error } = await supabase.from('user_embeddings').insert(entries);
  if (error) console.error('storeEmbeddings error:', error);
};

/**
 * Query the `match_user_embeddings` Postgres function to find embeddings similar
 * to the provided text.
 *
 * @param {string} query - Text query to embed and search with
 * @param {string} userId - User whose embeddings should be searched
 * @param {number} [k=5] - Number of matches to return
 * @param {import('@supabase/supabase-js').SupabaseClient} client - Supabase
 *   client used for the RPC call
 */
export const querySimilarEmbeddings = async (query, userId, k = 5, client) => {
  const supabase = await resolveClient(client);
  if (!query || !userId) return [];
  try {
    const embedRes = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: query,
      user: userId,
    });
    const vector = embedRes.data[0].embedding;
    const { data, error } = await supabase.rpc('match_user_embeddings', {
      query_embedding: vector,
      match_user_id: userId,
      match_count: k,
    });
    if (error) {
      console.error('querySimilarEmbeddings error:', error);
      return [];
    }
    return data || [];
  } catch (error) {
    console.error('querySimilarEmbeddings error:', error);
    return [];
  }
};

/**
 * Convert any supported database record into a plain text description. This
 * function delegates to the helpers in `embeddingHelpers` based on table name.
 *
 * @param {string} table - one of `study_sessions`, `topics`, `study_goals` or
 *   `materials`
 * @param {Object} record - Database row to convert
 * @returns {string} Formatted text ready for embedding
 */
export const recordToText = async (table, record = {}) => {
  switch (table) {
    case 'study_sessions':
      return sessionToText(record);
    case 'topics':
      return topicToText(record);
    case 'study_goals':
      return goalToText(record);
    case 'materials':
      return materialToText(record);
    default:
      return '';
  }
}

/**
 * Generate an embedding for the provided text and store (or replace) it in the
 * database. If metadata specifying a table and id is provided, any previous
 * embedding for that record is removed so there is only one vector per entity.
 */
export const upsertEmbedding = async (
  userId,
  text,
  metadata = {},
  client
) => {
  const supabase = await resolveClient(client);
  if (!userId || !text) return;
  const [entry] = await generateEmbeddings(userId, [
    { content: text, metadata },
  ]);
  if (!entry) return;
  if (metadata.table && metadata.id) {
    await supabase
      .from('user_embeddings')
      .delete()
      .eq('user_id', userId)
      .eq('metadata->>table', metadata.table)
      .eq('metadata->>id', String(metadata.id));
  }
  const { error } = await supabase.from('user_embeddings').insert(entry);
  if (error) console.error('upsertEmbedding error:', error);
};

/**
 * Remove an embedding associated with a specific table/id pair for a user.
 */
export const deleteEmbedding = async (
  userId,
  metadata = {},
  client
) => {
  const supabase = await resolveClient(client);
  if (!userId || !metadata.table || !metadata.id) return;
  const { error } = await supabase
    .from('user_embeddings')
    .delete()
    .eq('user_id', userId)
    .eq('metadata->>table', metadata.table)
    .eq('metadata->>id', String(metadata.id));
  if (error) console.error('deleteEmbedding error:', error);
};

/**
 * High level helper used by API routes to insert, update or delete embeddings
 * when corresponding records change. It converts the record to text and then
 * upserts or removes the vector from the database.
 */
export const handleEmbeddingUpdate = async (
  action,
  table,
  record,
  client
) => {
  const supabase = await resolveClient(client);
  if (!record || !record.user_id) return;
  const metadata = { table, id: record.id };
  if (action === 'delete') {
    await deleteEmbedding(record.user_id, metadata, supabase);
  } else {
    const text = await recordToText(table, record);
    if (text) await upsertEmbedding(record.user_id, text, metadata, supabase);
  }
};

