import { useState } from 'react';
import { createQuizAttempt } from '../utils/flashcardUtils';

export const useQuiz = (cards = []) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  const currentCard = cards[currentIndex];

  const answer = (isCorrect) => {
    if (isCorrect) setCorrectCount((c) => c + 1);
    setCurrentIndex((i) => i + 1);
  };

  const isFinished = currentIndex >= cards.length;

  const score = Math.round((correctCount / cards.length) * 100) || 0;

  return { currentCard, currentIndex, isFinished, score, answer };
};

export const saveQuizResult = async (userId, topicId, score) => {
  if (!userId) return;
  await createQuizAttempt({ user_id: userId, topic_id: topicId, score });
};

export default useQuiz;