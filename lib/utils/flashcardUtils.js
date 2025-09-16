import { fetchWithAuth } from './apiUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export const createFlashcardSet = async (set, client = supabase) => {
  const { data, error } = await client.from('flashcard_sets').insert(set).select().single();
  return { data, error };
};

export const updateFlashcardSet = async (id, updates, client = supabase) => {
  const { data, error } = await client
    .from('flashcard_sets')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  return { data, error };
};

export const fetchFlashcardSets = async (userId, topicId, client = supabase) => {
  let query = client.from('flashcard_sets').select('*').eq('user_id', userId);
  if (topicId) query = query.eq('topic_id', topicId);
  const { data, error } = await query.order('created_at', { ascending: false });
  return { data, error };
};

export const deleteFlashcardSet = async (id, client = supabase) => {
  // Remove all flashcards associated with this set before deleting the set
  const { error: cardError } = await client
    .from('flashcards')
    .delete()
    .eq('set_id', id);
  if (cardError) return { error: cardError };

  const { error } = await client
    .from('flashcard_sets')
    .delete()
    .eq('id', id);
  return { error };
};

export const createFlashcard = async (card, client = supabase) => {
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

export const fetchFlashcards = async (setId, client = supabase) => {
  const { data, error } = await client.from('flashcards').select('*').eq('set_id', setId);
  return { data, error };
};

export const deleteFlashcard = async (id, client = supabase) => {
  const { error } = await client.from('flashcards').delete().eq('id', id);
  return { error };
};

export const updateFlashcard = async (id, updates, client = supabase) => {
  const { data, error } = await client
    .from('flashcards')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  return { data, error };
};

export const createQuizAttempt = async (attempt, client = supabase) => {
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

export const fetchQuizAttempts = async (userId, topicId, client = supabase) => {
  let query = client.from('quiz_attempts').select('*').eq('user_id', userId);
  if (topicId) query = query.eq('topic_id', topicId);
  const { data, error } = await query.order('created_at', { ascending: false });
  return { data, error };
};

export const generateFlashcards = async (
  materialId,
  numCards,
  customPrompt,
  title,
  topicId,
  topicName,
  difficulty,
  includeExplanations
) => {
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