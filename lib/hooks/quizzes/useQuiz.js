import { useState, useEffect } from 'react';
import { createQuizAttempt } from '../../utils/flashcardUtils';

export const useQuiz = (cards = []) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  // Reset quiz state whenever the card set changes
  useEffect(() => {
    setCurrentIndex(0);
    setCorrectCount(0);
  }, [cards]);

  const currentCard = cards[currentIndex];

  const answer = (isCorrect) => {
    if (isCorrect) setCorrectCount((c) => c + 1);
    setCurrentIndex((i) => i + 1);
  };

  const isFinished = currentIndex >= cards.length;

  const totalCards = cards.length;
  const wrongCount = totalCards - correctCount;
  const score = Math.round((correctCount / totalCards) * 100) || 0;

  return {
    currentCard,
    currentIndex,
    isFinished,
    score,
    correctCount,
    wrongCount,
    totalCards,
    answer,
  };
};

export const saveQuizResult = async (
  userId,
  topicId,
  score,
  correctCount,
  wrongCount,
  totalCards,
  setId
) => {
  if (!userId) return;
  await createQuizAttempt({
    user_id: userId,
    topic_id: topicId,
    score,
    correct_count: correctCount,
    wrong_count: wrongCount,
    total_cards: totalCards,
    set_id: setId
  });
};

export default useQuiz;