import OpenAI from 'openai';
import type { SupabaseClient } from '@supabase/supabase-js';
import { sessionToText, topicToText, goalToText, materialToText } from './embeddingHelpers';
import { createServerSupabase } from '@/lib/supabase/server';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

type EmbeddingInput =
  | string
  | {
    content: string;
    metadata?: Record<string, unknown>;
  };

type EmbeddingRow = {
  user_id: string;
  content: string;
  embedding: number[];
  metadata: Record<string, unknown> | null;
};

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const resolveClient = async (
  client?: GenericSupabaseClient | null
): Promise<GenericSupabaseClient> => client ?? (await createServerSupabase());

export const generateEmbeddings = async (
  userId: string,
  data: EmbeddingInput[] = []
): Promise<EmbeddingRow[]> => {
  if (!userId || !Array.isArray(data) || data.length === 0) return [];
  try {
    const normalized = data
      .map((item) => {
        if (typeof item === 'string') {
          return { content: item, metadata: null as Record<string, unknown> | null };
        }
        if (item && typeof item.content === 'string' && item.content.trim()) {
          return {
            content: item.content,
            metadata: item.metadata ?? null,
          };
        }
        return null;
      })
      .filter((entry): entry is { content: string; metadata: Record<string, unknown> | null } => entry !== null);

    if (!normalized.length) return [];

    const inputs = normalized.map((entry) => entry.content);
    const res = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: inputs,
      user: userId,
    });
    const rows: EmbeddingRow[] = [];
    res.data.forEach((embedding, idx) => {
      const normalizedEntry = normalized[idx];
      if (!normalizedEntry) return;
      const { content } = normalizedEntry;
      if (typeof content !== 'string') return;
      rows.push({
        user_id: userId,
        content,
        embedding: embedding.embedding,
        metadata: normalizedEntry.metadata ?? null,
      });
    });
    return rows;
  } catch (error) {
    console.error('generateEmbeddings error:', error);
    return [];
  }
};

export const storeEmbeddings = async (
  entries: EmbeddingRow[] = [],
  client?: GenericSupabaseClient | null
): Promise<void> => {
  const supabase = await resolveClient(client);
  if (!Array.isArray(entries) || entries.length === 0) return;
  const { error } = await supabase.from('user_embeddings').insert(entries);
  if (error) console.error('storeEmbeddings error:', error);
};

export const querySimilarEmbeddings = async (
  query: string,
  userId: string,
  k = 5,
  client?: GenericSupabaseClient | null
): Promise<any[]> => {
  const supabase = await resolveClient(client);
  if (!query || !userId) return [];
  try {
    const embedRes = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: query,
      user: userId,
    });
    const vector = embedRes.data[0]?.embedding;
    if (!vector) return [];
    const { data, error } = await supabase.rpc('match_user_embeddings', {
      query_embedding: vector,
      match_user_id: userId,
      match_count: k,
    });
    if (error) {
      console.error('querySimilarEmbeddings error:', error);
      return [];
    }
    return data ?? [];
  } catch (error) {
    console.error('querySimilarEmbeddings error:', error);
    return [];
  }
};

export const recordToText = async (
  table: string,
  record: Record<string, any> = {}
): Promise<string> => {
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
};

export const upsertEmbedding = async (
  userId: string,
  text: string,
  metadata: Record<string, unknown> = {},
  client?: GenericSupabaseClient | null
): Promise<void> => {
  const supabase = await resolveClient(client);
  if (!userId || !text) return;
  const [entry] = await generateEmbeddings(userId, [{ content: text, metadata }]);
  if (!entry) return;
  if (metadata.table && metadata.id) {
    await supabase
      .from('user_embeddings')
      .delete()
      .eq('user_id', userId)
      .eq('metadata->>table', metadata.table as string)
      .eq('metadata->>id', String(metadata.id));
  }
  const { error } = await supabase.from('user_embeddings').insert(entry);
  if (error) console.error('upsertEmbedding error:', error);
};

export const deleteEmbedding = async (
  userId: string,
  metadata: Record<string, unknown> = {},
  client?: GenericSupabaseClient | null
): Promise<void> => {
  const supabase = await resolveClient(client);
  if (!userId || !metadata.table || !metadata.id) return;
  const { error } = await supabase
    .from('user_embeddings')
    .delete()
    .eq('user_id', userId)
    .eq('metadata->>table', metadata.table as string)
    .eq('metadata->>id', String(metadata.id));
  if (error) console.error('deleteEmbedding error:', error);
};

export const handleEmbeddingUpdate = async (
  action: string,
  table: string,
  record: Record<string, any>,
  client?: GenericSupabaseClient | null
): Promise<void> => {
  const supabase = await resolveClient(client);
  if (!record || !record.user_id) return;
  const metadata = { table, id: record.id };
  if (action === 'delete') {
    await deleteEmbedding(record.user_id, metadata, supabase);
  } else {
    const text = await recordToText(table, record);
    if (text) {
      await upsertEmbedding(record.user_id, text, metadata, supabase);
    }
  }
};
