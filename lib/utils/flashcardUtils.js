import { supabase } from '@/lib/supabaseClient';

export const createFlashcardSet = async (set) => {
  const { data, error } = await supabase.from('flashcard_sets').insert(set).select().single();
  return { data, error };
};

export const fetchFlashcardSets = async (userId, topicId) => {
  let query = supabase.from('flashcard_sets').select('*').eq('user_id', userId);
  if (topicId) query = query.eq('topic_id', topicId);
  const { data, error } = await query.order('created_at', { ascending: false });
  return { data, error };
};

export const deleteFlashcardSet = async (id) => {
  const { error } = await supabase.from('flashcard_sets').delete().eq('id', id);
  return { error };
};

export const createFlashcard = async (card) => {
  const { data, error } = await supabase.from('flashcards').insert(card).select().single();
  return { data, error };
};

export const fetchFlashcards = async (setId) => {
  const { data, error } = await supabase.from('flashcards').select('*').eq('set_id', setId);
  return { data, error };
};

export const deleteFlashcard = async (id) => {
  const { error } = await supabase.from('flashcards').delete().eq('id', id);
  return { error };
};

export const createQuizAttempt = async (attempt) => {
  const { data, error } = await supabase.from('quiz_attempts').insert(attempt).select().single();
  return { data, error };
};

export const fetchQuizAttempts = async (userId, topicId) => {
  let query = supabase.from('quiz_attempts').select('*').eq('user_id', userId);
  if (topicId) query = query.eq('topic_id', topicId);
  const { data, error } = await query.order('created_at', { ascending: false });
  return { data, error };
};

export const generateFlashcardsFromMaterial = async (materialId) => {
  const res = await fetch('/api/generate-flashcards', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ materialId }),
  });
  if (!res.ok) {
    const { error } = await res.json();
    throw new Error(error || 'Generation failed');
  }
  return res.json();
};