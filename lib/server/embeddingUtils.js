"use server"
// Server-only utilities for generating and storing embeddings.
// Placed under lib/server so the OpenAI API key never reaches the browser.
import OpenAI from 'openai';
import { supabase } from '@/lib/supabaseClient';
import {
  sessionToText,
  topicToText,
  goalToText,
  materialToText
} from './embeddingHelpers';
// Instantiate OpenAI client using secret API key.
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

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

export const storeEmbeddings = async (entries = [], client = supabase) => {
  if (!Array.isArray(entries) || entries.length === 0) return;
  const { error } = await client.from('user_embeddings').insert(entries);
  if (error) console.error('storeEmbeddings error:', error);
};

export const querySimilarEmbeddings = async (query, userId, k = 5, client = supabase) => {
  if (!query || !userId) return [];
  try {
    const embedRes = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: query,
      user: userId,
    });
    const vector = embedRes.data[0].embedding;
    const { data, error } = await client.rpc('match_user_embeddings', {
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
 * Main dispatcher: converts a record of the given table into a single text string.
 * @param {string} table - one of 'study_sessions', 'topics', 'study_goals', 'materials'
 * @param {Object} record - the database row object
 * @returns {string} - formatted text for embedding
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

export const upsertEmbedding = async (
  userId,
  text,
  metadata = {},
  client = supabase
) => {
  if (!userId || !text) return;
  const [entry] = await generateEmbeddings(userId, [
    { content: text, metadata },
  ]);
  if (!entry) return;
  if (metadata.table && metadata.id) {
    console.log('Upserting embedding for:', metadata);
    await client
      .from('user_embeddings')
      .delete()
      .eq('user_id', userId)
      .eq('metadata->>table', metadata.table)
      .eq('metadata->>id', String(metadata.id));
  }
  const { error } = await client.from('user_embeddings').insert(entry);
  if (error) console.error('upsertEmbedding error:', error);
  console.log('Embedding upserted:', entry);
};

export const deleteEmbedding = async (
  userId,
  metadata = {},
  client = supabase
) => {
  if (!userId || !metadata.table || !metadata.id) return;
  const { error } = await client
    .from('user_embeddings')
    .delete()
    .eq('user_id', userId)
    .eq('metadata->>table', metadata.table)
    .eq('metadata->>id', String(metadata.id));
  if (error) console.error('deleteEmbedding error:', error);
};

export const handleEmbeddingUpdate = async (
  action,
  table,
  record,
  client = supabase
) => {
  if (!record || !record.user_id) return;
  const metadata = { table, id: record.id };
  if (action === 'delete') {
    await deleteEmbedding(record.user_id, metadata, client);
  } else {
    console.log(`Handling embedding ${action} for:`, metadata);
    const text = await recordToText(action, record);
    console.log('Generated text for embedding:', text);
    if (text) await upsertEmbedding(record.user_id, text, metadata, client);
  }
};

