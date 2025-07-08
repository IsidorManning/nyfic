"use client";
import { useState } from 'react';
import Flashcard from './Flashcard';
import { Button } from '@mui/material';
import useQuiz, { saveQuizResult } from '@/lib/hooks/useQuiz';
import { useAuth } from '@/lib/AuthContext';

const FlashcardStudy = ({ cards, topicId, onFinish }) => {
  const quiz = useQuiz(cards);
  const { user } = useAuth();

  if (quiz.isFinished) {
    saveQuizResult(user?.id, topicId, quiz.score);
    return (
      <div className="space-y-4 text-white text-center">
        <p>Quiz finished! Score: {quiz.score}%</p>
        <Button variant="contained" onClick={onFinish} sx={{ bgcolor: '#CEABB1', color: 'white', '&:hover': { bgcolor: '#b88d93' } }}>
          Close
        </Button>
      </div>
    );
  }

  const card = quiz.currentCard;
  return (
    <div className="space-y-4">
      <Flashcard question={card.question} answer={card.answer} />
      <div className="flex justify-center gap-4">
        <Button variant="outlined" onClick={() => quiz.answer(false)} sx={{ color: 'white', borderColor: '#CEABB1' }}>I was wrong</Button>
        <Button variant="contained" onClick={() => quiz.answer(true)} sx={{ bgcolor: '#CEABB1', color: 'white', '&:hover': { bgcolor: '#b88d93' } }}>I was right</Button>
      </div>
    </div>
  );
};

export default FlashcardStudy;