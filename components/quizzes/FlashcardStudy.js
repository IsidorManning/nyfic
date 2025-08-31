"use client";
import Flashcard from './Flashcard';
import {
  Button,
  TextField,
  FormControlLabel,
  Checkbox,
  LinearProgress,
} from '@mui/material';
import useQuiz, { saveQuizResult } from '@/lib/hooks/useQuiz';
import { useAuth } from '@/lib/AuthContext';
import { useEffect, useRef, useState, useMemo } from 'react';
import MentorPrompt from '@/components/ai/MentorPrompt';
import { useOpenMentorWithPrompt } from '@/lib/useOpenMentorWithPrompt';
import { PRESET_MENTOR_PROMPTS } from '@/lib/utils/mentorPrompts';

const FlashcardStudy = ({ cards, topicId, setId, onFinish }) => {
  const [filter, setFilter] = useState('');
  const [numCards, setNumCards] = useState(cards.length);
  const [shuffle, setShuffle] = useState(true);
  const [studyCards, setStudyCards] = useState([]);
  const [started, setStarted] = useState(false);

  const filteredCards = useMemo(() => {
    if (!filter) return cards;
    const lower = filter.toLowerCase();
    return cards.filter(
      (c) =>
        c.question.toLowerCase().includes(lower) ||
        c.answer.toLowerCase().includes(lower)
    );
  }, [cards, filter]);

  useEffect(() => {
    setNumCards(filteredCards.length);
  }, [filteredCards]);

  const quiz = useQuiz(studyCards);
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

  const handleStart = () => {
    let selected = filteredCards;
    if (shuffle) selected = [...selected].sort(() => Math.random() - 0.5);
    selected = selected.slice(0, Math.min(numCards, selected.length));
    setStudyCards(selected);
    setStarted(true);
  };

  if (!started) {
    return (
      <div className="space-y-4 text-white flex flex-col items-center">
        <TextField
          label="Filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          fullWidth
          sx={{
            '& .MuiOutlinedInput-root': {
              '& fieldset': { borderColor: '#CEABB1' },
              '&:hover fieldset': { borderColor: '#CEABB1' },
              '&.Mui-focused fieldset': { borderColor: '#CEABB1' },
              bgcolor: 'black',
            },
            '& .MuiInputLabel-root': {
              color: 'white',
              '&.Mui-focused': { color: '#CEABB1' },
            },
            '& .MuiInputBase-input': { color: 'white' },
          }}
        />
        <TextField
          label="Number of Cards"
          type="number"
          value={numCards}
          onChange={(e) => setNumCards(parseInt(e.target.value, 10))}
          fullWidth
          inputProps={{ min: 1, max: filteredCards.length }}
          helperText={`Max ${filteredCards.length}`}
          sx={{
            '& .MuiOutlinedInput-root': {
              '& fieldset': { borderColor: '#CEABB1' },
              '&:hover fieldset': { borderColor: '#CEABB1' },
              '&.Mui-focused fieldset': { borderColor: '#CEABB1' },
              bgcolor: 'black',
            },
            '& .MuiInputLabel-root': {
              color: 'white',
              '&.Mui-focused': { color: '#CEABB1' },
            },
            '& .MuiInputBase-input': { color: 'white' },
          }}
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={shuffle}
              onChange={(e) => setShuffle(e.target.checked)}
              sx={{ color: 'white', '&.Mui-checked': { color: '#CEABB1' } }}
            />
          }
          label="Shuffle cards"
        />
        <div className="flex gap-4">
          <Button
            variant="outlined"
            onClick={onFinish}
            sx={{ color: 'white', borderColor: '#CEABB1' }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleStart}
            disabled={filteredCards.length === 0}
            sx={{ bgcolor: '#CEABB1', color: 'black', '&:hover': { bgcolor: '#b88d93' } }}
          >
            Start
          </Button>
        </div>
      </div>
    );
  }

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