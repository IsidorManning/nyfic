import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';
import { fetchWithAuth } from './apiUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

type GenericSupabaseClient = SupabaseClient<any, any, any>;
type FlashcardSetRecord = Record<string, unknown>;
type FlashcardRecord = Record<string, unknown>;
type QuizAttemptRecord = Record<string, unknown>;

const supabase = createBrowserSupabase();

export const createFlashcardSet = async (
  set: FlashcardSetRecord,
  client: GenericSupabaseClient = supabase
): Promise<{ data: FlashcardSetRecord | null; error: PostgrestError | null }> => {
  const { data, error } = await client.from('flashcard_sets').insert(set).select().single();
  return { data, error };
};

export const updateFlashcardSet = async (
  id: string,
  updates: FlashcardSetRecord,
  client: GenericSupabaseClient = supabase
): Promise<{ data: FlashcardSetRecord | null; error: PostgrestError | null }> => {
  const { data, error } = await client
    .from('flashcard_sets')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  return { data, error };
};

export const fetchFlashcardSets = async (
  userId: string,
  topicId?: string,
  client: GenericSupabaseClient = supabase
): Promise<{ data: FlashcardSetRecord[] | null; error: PostgrestError | null }> => {
  let query = client.from('flashcard_sets').select('*').eq('user_id', userId);
  if (topicId) query = query.eq('topic_id', topicId);
  const { data, error } = await query.order('created_at', { ascending: false });
  return { data, error };
};

export const deleteFlashcardSet = async (
  id: string,
  client: GenericSupabaseClient = supabase
): Promise<{ error: PostgrestError | null }> => {
  const { error: cardError } = await client
    .from('flashcards')
    .delete()
    .eq('set_id', id);
  if (cardError) return { error: cardError };

  const { error } = await client.from('flashcard_sets').delete().eq('id', id);
  return { error };
};

export const createFlashcard = async (
  card: FlashcardRecord,
  client: GenericSupabaseClient = supabase
): Promise<{ data: FlashcardRecord | null; error: PostgrestError | null }> => {
  const { data, error } = await client
    .from('flashcards')
    .insert(card)
    .select()
    .single();
  if (error) {
    console.error('createFlashcard error:', error);
    return { data: null, error };
  }
  return { data, error };
};

export const fetchFlashcards = async (
  setId: string,
  client: GenericSupabaseClient = supabase
): Promise<{ data: FlashcardRecord[] | null; error: PostgrestError | null }> => {
  const { data, error } = await client.from('flashcards').select('*').eq('set_id', setId);
  return { data, error };
};

export const deleteFlashcard = async (
  id: string,
  client: GenericSupabaseClient = supabase
): Promise<{ error: PostgrestError | null }> => {
  const { error } = await client.from('flashcards').delete().eq('id', id);
  return { error };
};

export const updateFlashcard = async (
  id: string,
  updates: FlashcardRecord,
  client: GenericSupabaseClient = supabase
): Promise<{ data: FlashcardRecord | null; error: PostgrestError | null }> => {
  const { data, error } = await client
    .from('flashcards')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  return { data, error };
};

export const createQuizAttempt = async (
  attempt: QuizAttemptRecord,
  client: GenericSupabaseClient = supabase
): Promise<{ data: QuizAttemptRecord | null; error: PostgrestError | null }> => {
  const { data, error } = await client
    .from('quiz_attempts')
    .insert(attempt)
    .select()
    .single();
  if (error) {
    console.error('createQuizAttempt error:', error);
    return { data: null, error };
  }
  return { data, error };
};

export const fetchQuizAttempts = async (
  userId: string,
  topicId?: string,
  client: GenericSupabaseClient = supabase
): Promise<{ data: QuizAttemptRecord[] | null; error: PostgrestError | null }> => {
  let query = client.from('quiz_attempts').select('*').eq('user_id', userId);
  if (topicId) query = query.eq('topic_id', topicId);
  const { data, error } = await query.order('created_at', { ascending: false });
  return { data, error };
};

export const generateFlashcards = async (
  materialId: string,
  numCards: number,
  customPrompt: string | null,
  title: string | null,
  topicId: string | null,
  topicName: string | null,
  difficulty: string | null,
  includeExplanations: boolean
): Promise<any> => {
  const res = await fetchWithAuth('/api/generate-flashcards', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      materialId,
      numCards,
      customPrompt,
      title,
      topicId,
      topicName,
      difficulty,
      includeExplanations,
    }),
  });
  if (!res.ok) {
    const { error } = await res.json();
    const msg = error || 'Generation failed';
    throw new Error(msg);
  }
  return res.json();
};
