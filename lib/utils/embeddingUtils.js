import OpenAI from 'openai';
import { supabase } from '@/lib/supabaseClient';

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

export const recordToText = (table, record = {}) => {
  switch (table) {
    case 'study_sessions':
      return `Study session on ${record.topic_name || 'General'} lasting ${(
        (record.total_seconds || 0) / 60
      ).toFixed(0)} minutes.`;
    case 'topics':
      return `${record.name || ''} ${record.description || ''} ${record.notes || ''}`.trim();
    case 'study_goals':
      return `${record.title || record.goal_type || ''}: ${record.description || ''}`.trim();
    case 'materials':
      return `${record.title || ''} ${record.description || ''}`.trim();
    default:
      return '';
  }
};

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
    await client
      .from('user_embeddings')
      .delete()
      .eq('user_id', userId)
      .eq('metadata->>table', metadata.table)
      .eq('metadata->>id', String(metadata.id));
  }
  const { error } = await client.from('user_embeddings').insert(entry);
  if (error) console.error('upsertEmbedding error:', error);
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
    const text = recordToText(table, record);
    if (text) await upsertEmbedding(record.user_id, text, metadata, client);
  }
};

export const requestEmbeddingUpdate = async (
  table,
  record,
  action = 'upsert',
  token
) => {
  if (!token) return;
  try {
    await fetch('/api/update-embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action, table, record }),
    });
  } catch (error) {
    console.error('requestEmbeddingUpdate error:', error);
  }
};
