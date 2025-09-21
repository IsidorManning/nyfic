import { useState, useEffect, useCallback } from 'react';
import {
  createFlashcardSet,
  fetchFlashcardSets,
  deleteFlashcardSet,
  createFlashcard,
  fetchFlashcards,
  deleteFlashcard,
  updateFlashcardSet,
  updateFlashcard,
  fetchQuizAttempts
} from '../../utils/flashcardUtils';
import {
  canAddFlashcardSet,
  canAddFlashcardsToSet,
} from '../../utils/quota/flashcardQuota';
import { FLASHCARD_SET_LIMITS, CARDS_PER_SET_LIMITS } from '../../utils/constants';

export const useFlashcards = (user) => {
  const [sets, setSets] = useState([]);
  const [currentCards, setCurrentCards] = useState([]);
  const [attempts, setAttempts] = useState([]);

  const loadSets = useCallback(async () => {
    if (!user) return;
    const { data } = await fetchFlashcardSets(user.id);
    const { data: attemptData } = await fetchQuizAttempts(user.id);
    setAttempts(attemptData || []);

    if (!data) {
      setSets([]);
      return;
    }
    const setsWithCounts = await Promise.all(
      data.map(async (s) => {
        const { data: cards } = await fetchFlashcards(s.id);
        const setAttempts = (attemptData || []).filter((a) => a.set_id === s.id);
        const studyCount = setAttempts.length;
        const lastStudied = setAttempts.reduce(
          (latest, a) => (latest && new Date(latest) > new Date(a.created_at) ? latest : a.created_at),
          null
        );
        return { ...s, cardCount: (cards || []).length, studyCount, lastStudied };
      })
    );
    setSets(setsWithCounts);
  }, [user]);

  useEffect(() => {
    loadSets();
  }, [loadSets]);

  const addSet = async (set) => {
    const allowed = await canAddFlashcardSet(user.id);
    if (!allowed) {
      return {
        data: null,
        error: new Error(
          `Free plan allows up to ${FLASHCARD_SET_LIMITS.free} flashcard sets.`
        ),
      };
    }
    const { data, error } = await createFlashcardSet({ ...set, user_id: user.id });
    if (!error && data) setSets((prev) => [{ ...data, cardCount: 0 }, ...prev]);
    return { data, error };
  };

  const editSet = async (id, updates) => {
    const { data, error } = await updateFlashcardSet(id, updates);
    if (!error && data) {
      setSets((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
    }
    return { data, error };
  };

  const removeSet = async (id) => {
    await deleteFlashcardSet(id);
    setSets((prev) => prev.filter((s) => s.id !== id));
    setCurrentCards((prev) => prev.filter((c) => c.set_id !== id));
  };

  const loadCards = async (setId) => {
    const { data } = await fetchFlashcards(setId);
    setCurrentCards(data || []);
  };

  const addCard = async (card) => {
    const allowed = await canAddFlashcardsToSet(user.id, card.set_id, 1);
    if (!allowed) {
      return {
        data: null,
        error: new Error(
          `Free plan allows up to ${CARDS_PER_SET_LIMITS.free} cards per set.`
        ),
      };
    }
    const { data, error } = await createFlashcard({
      ...card,
      user_id: user.id,
      ai_generated: Boolean(card.ai_generated),
    });
    if (!error && data) setCurrentCards((prev) => [data, ...prev]);
    return { data, error };
  };

  const editCard = async (id, updates) => {
    const { data, error } = await updateFlashcard(id, updates);
    if (!error && data) {
      setCurrentCards((prev) => prev.map((c) => (c.id === id ? data : c)));
    }
    return { data, error };
  };

  const removeCard = async (id) => {
    await deleteFlashcard(id);
    setCurrentCards((prev) => prev.filter((c) => c.id !== id));
  };

  return {
    sets,
    currentCards,
    quizAttempts: attempts,
    loadSets,
    addSet,
    editSet,
    removeSet,
    loadCards,
    addCard,
    editCard,
    removeCard,
  };
};

export default useFlashcards;