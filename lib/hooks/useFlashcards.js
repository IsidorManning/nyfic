import { useState, useEffect, useCallback } from 'react';
import {
  createFlashcardSet,
  fetchFlashcardSets,
  deleteFlashcardSet,
  createFlashcard,
  fetchFlashcards,
  deleteFlashcard
} from '../utils/flashcardUtils';

export const useFlashcards = (user) => {
  const [sets, setSets] = useState([]);
  const [currentCards, setCurrentCards] = useState([]);

  const loadSets = useCallback(async () => {
    if (!user) return;
    const { data } = await fetchFlashcardSets(user.id);
    setSets(data || []);
  }, [user]);

  useEffect(() => {
    loadSets();
  }, [loadSets]);

  const addSet = async (set) => {
    const { data, error } = await createFlashcardSet({ ...set, user_id: user.id });
    if (!error && data) setSets((prev) => [data, ...prev]);
    return { data, error };
  };

  const removeSet = async (id) => {
    await deleteFlashcardSet(id);
    setSets((prev) => prev.filter((s) => s.id !== id));
  };

  const loadCards = async (setId) => {
    const { data } = await fetchFlashcards(setId);
    setCurrentCards(data || []);
  };

  const addCard = async (card) => {
    const { data, error } = await createFlashcard(card);
    if (!error && data) setCurrentCards((prev) => [data, ...prev]);
    return { data, error };
  };

  const removeCard = async (id) => {
    await deleteFlashcard(id);
    setCurrentCards((prev) => prev.filter((c) => c.id !== id));
  };

  return { sets, currentCards, loadSets, addSet, removeSet, loadCards, addCard, removeCard };
};

export default useFlashcards;