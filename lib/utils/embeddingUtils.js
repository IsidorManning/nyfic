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