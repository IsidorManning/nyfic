"use client";
import Flashcard from './Flashcard';
import { Button, LinearProgress } from '@mui/material';
import useQuiz, { saveQuizResult } from '@/lib/hooks/quizzes/useQuiz';
import { useAuth } from '@/lib/AuthContext';
import { useEffect, useRef } from 'react';
import MentorPrompt from '@/components/ai/MentorPrompt';

const FlashcardStudy = ({ cards, topicId, setId, onFinish }) => {
  const quiz = useQuiz(cards);
  const { user } = useAuth();
  const hasSaved = useRef(false);

  useEffect(() => {
    if (quiz.isFinished && !hasSaved.current) {
      hasSaved.current = true;
      saveQuizResult(
        user?.id,
        topicId,
        quiz.score,
        quiz.correctCount,
        quiz.wrongCount,
        quiz.totalCards,
        setId
      );
    }
  }, [
    quiz.isFinished,
    quiz.score,
    quiz.correctCount,
    quiz.wrongCount,
    quiz.totalCards,
    user?.id,
    topicId,
    setId,
  ]);

  if (quiz.isFinished) {
    return (
      <div className="space-y-4 text-white text-center">
        <p>Quiz finished! Score: {quiz.score}%</p>
        <p>
          Correct: {quiz.correctCount} | Wrong: {quiz.wrongCount}
        </p>
        <MentorPrompt
          text="Want me to reflect with you?"
          mentorPromptKey="weak_topic_plan"
          mentorContext={{
            topicId,
            topicName: 'this topic',
            stats: {
              score: quiz.score,
              correct: quiz.correctCount,
              wrong: quiz.wrongCount,
              total: quiz.totalCards,
            },
          }}
        />
        <Button
          variant="contained"
          onClick={onFinish}
          sx={{ bgcolor: '#CEABB1', color: 'white', '&:hover': { bgcolor: '#b88d93' } }}
        >
          Close
        </Button>
      </div>
    );
  }

  const card = quiz.currentCard;
  return (
    <div className="space-y-4 flex justyfi-center items-center flex-col w-full">
      <div className="w-full text-white text-center space-y-2">
        <p>
          Card {Math.min(quiz.currentIndex + 1, quiz.totalCards)} / {quiz.totalCards}
        </p>
        <LinearProgress
          variant="determinate"
          value={(quiz.currentIndex / quiz.totalCards) * 100}
          sx={{
            '& .MuiLinearProgress-bar': { backgroundColor: '#CEABB1' },
            backgroundColor: '#333',
          }}
        />
        <p>
          Correct: {quiz.correctCount} | Wrong: {quiz.wrongCount} | Remaining:{' '}
          {quiz.totalCards - quiz.currentIndex}
        </p>
      </div>
      <Flashcard question={card.question} answer={card.answer} />
      <div className="flex justify-center gap-4">
        <Button
          variant="outlined"
          onClick={() => quiz.answer(false)}
          sx={{ color: 'white', borderColor: '#CEABB1' }}
        >
          I was wrong
        </Button>
        <Button
          variant="contained"
          onClick={() => quiz.answer(true)}
          sx={{ bgcolor: '#CEABB1', color: 'white', '&:hover': { bgcolor: '#b88d93' } }}
        >
          I was right
        </Button>
      </div>
    </div>
  );
};

export default FlashcardStudy;