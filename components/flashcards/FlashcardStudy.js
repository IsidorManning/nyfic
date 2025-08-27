"use client";
import Flashcard from './Flashcard';
import { Button } from '@mui/material';
import useQuiz, { saveQuizResult } from '@/lib/hooks/useQuiz';
import { useAuth } from '@/lib/AuthContext';
import { useEffect, useRef } from 'react';
import MentorPrompt from '@/components/mentor/MentorPrompt';
import { useOpenMentorWithPrompt } from '@/lib/useOpenMentorWithPrompt';
import { PRESET_MENTOR_PROMPTS } from '@/lib/utils/mentorPrompts';

const FlashcardStudy = ({ cards, topicId, setId, onFinish }) => {
  const quiz = useQuiz(cards);
  const { user } = useAuth();
  const hasSaved = useRef(false);
  const openMentorWithPrompt = useOpenMentorWithPrompt();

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
          text="You seem weak on this topic — want me to make a study plan?"
          onClick={() =>
            openMentorWithPrompt(
              PRESET_MENTOR_PROMPTS.weak_topic_plan.prompt('this topic'),
              {
                topicId,
                stats: {
                  score: quiz.score,
                  correct: quiz.correctCount,
                  wrong: quiz.wrongCount,
                  total: quiz.totalCards,
                },
              }
            )
          }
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
    <div className="space-y-4 flex justyfi-center items-center flex-col">
      <Flashcard question={card.question} answer={card.answer} />
      <div className="flex justify-center gap-4">
        <Button variant="outlined" onClick={() => quiz.answer(false)} sx={{ color: 'white', borderColor: '#CEABB1' }}>I was wrong</Button>
        <Button variant="contained" onClick={() => quiz.answer(true)} sx={{ bgcolor: '#CEABB1', color: 'white', '&:hover': { bgcolor: '#b88d93' } }}>I was right</Button>
      </div>
    </div>
  );
};

export default FlashcardStudy;