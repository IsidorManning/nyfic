"use client";
import { useState, useEffect } from 'react';
import {
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  IconButton,
  Typography,
  Stack,
} from '@mui/material';
import SlideInSidebar from '@/components/SlideInSidebar';
import { useTopics } from '@/lib/hooks/useTopics';
import { useAuth } from '@/lib/AuthContext';
import { IconTrash, IconPlus } from '@tabler/icons-react';
import CustomDropdown from '@/components/ui/CustomDropdown';
import LimitMessage from '../LimitMessage';
import { LoadingIndicator } from '@/components/ui';

const FlashcardSetSidebar = ({
  isOpen,
  onClose,
  onSave,
  onGenerate,
  initialSet = null,
  materialId = null,
}) => {
  const { user } = useAuth();
  const { topics } = useTopics(user);
  const [title, setTitle] = useState('');
  const [topicId, setTopicId] = useState('');
  const [numCards, setNumCards] = useState(5);
  const [difficulty, setDifficulty] = useState('medium');
  const [cards, setCards] = useState([]);
  const [deletedIds, setDeletedIds] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialSet) {
      setTitle(initialSet.title || '');
      setTopicId(initialSet.topic_id || '');
      setCards(initialSet.cards || []);
    } else {
      setTitle('');
      setTopicId('');
      setCards([]);
    }
    setDeletedIds([]);
    setNumCards(5);
    setDifficulty('medium');
  }, [initialSet, materialId, isOpen]);

  const addEmptyCard = () => {
    setCards((prev) => [...prev, { question: '', answer: '' }]);
  };

  const updateCard = (index, field, value) => {
    setCards((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [field]: value } : c))
    );
  };

  const removeCard = (index) => {
    setCards((prev) => {
      const card = prev[index];
      if (card?.id) setDeletedIds((ids) => [...ids, card.id]);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const topicName =
      topics.find((t) => t.id === topicId || t.topic_id === topicId)?.name || null;
    onSave({
      id: initialSet?.id,
      title,
      topic_id: topicId || null,
      topic_name: topicName,
      cards,
      deletedIds,
    });
  };

  const handleGenerate = async () => {
    if (!materialId) return;
    const topicName =
      topics.find((t) => t.id === topicId || t.topic_id === topicId)?.name || null;
    setError('');
    try {
      setGenerating(true);
      await onGenerate({
        title,
        topicId,
        topicName,
        numCards,
        difficulty,
      });
    } catch (err) {
      setError(<LimitMessage message={err.message} />);
    }
    setGenerating(false);
  };

  return (
    <SlideInSidebar
      isOpen={isOpen}
      onClose={onClose}
      title={initialSet ? 'Edit Flashcard Set' : materialId ? 'Generate Flashcards' : 'New Flashcard Set'}
    >
      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {error && (
          <Typography color="error">{error}</Typography>
        )}
        <TextField
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          fullWidth
          sx={{
            'marginBottom': 2,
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
        <FormControl fullWidth>
          <CustomDropdown
            label="Topic"
            value={topicId || ''}
            onChange={(e) => setTopicId(e.target.value)}
            options={topics.map((topic) => ({
              value: topic.topic_id,
              label: topic.name,
            }))}
            sx={{ marginBottom: 2 }}
          />
        </FormControl>
        {materialId && !initialSet && (
          <>
            <TextField
              label="Number of Flashcards"
              type="number"
              value={numCards}
              onChange={(e) => setNumCards(parseInt(e.target.value, 10))}
              fullWidth
              sx={{
                marginBottom: 2,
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
            <FormControl fullWidth>
              <InputLabel id="diff-label" sx={{ color: 'white' }}>Difficulty</InputLabel>
              <Select
                labelId="diff-label"
                value={difficulty}
                label="Difficulty"
                onChange={(e) => setDifficulty(e.target.value)}
                sx={{ color: 'white', '.MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' } }}
              >
                <MenuItem value="easy">Easy</MenuItem>
                <MenuItem value="medium">Medium</MenuItem>
                <MenuItem value="hard">Hard</MenuItem>
              </Select>
            </FormControl>
          </>
        )}

        {!materialId && (
          <div className="space-y-4">
            <Typography sx={{ marginBottom: 2, marginTop: 2, color: 'white', fontWeight: 'bold' }}>
              Flashcards
            </Typography>
            {cards.map((card, idx) => (
              <Stack key={card.id || idx} direction="row" spacing={1} alignItems="center">
                <div className="flex-1 space-y-1">
                  <TextField
                    label="Question"
                    value={card.question}
                    onChange={(e) => updateCard(idx, 'question', e.target.value)}
                    fullWidth
                    multiline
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
                    label="Answer"
                    value={card.answer}
                    onChange={(e) => updateCard(idx, 'answer', e.target.value)}
                    fullWidth
                    multiline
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
                </div>
                <IconButton onClick={() => removeCard(idx)} sx={{ color: 'red' }}>
                  <IconTrash size={18} />
                </IconButton>
              </Stack>
            ))}
            <Button
              onClick={addEmptyCard}
              startIcon={<IconPlus size={18} />}
              sx={{ color: '#CEABB1' }}
            >
              Add Card
            </Button>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          {materialId && !initialSet && (
            <Button
              type="button"
              variant="contained"
              onClick={handleGenerate}
              sx={{ bgcolor: '#CEABB1', color: 'white', '&:hover': { bgcolor: '#b88d93' } }}
              disabled={generating}
            >
              {generating ? <LoadingIndicator /> : 'Generate'}
            </Button>
          )}
        </div>
        {initialSet && (
          <Button type="submit" variant="contained" sx={{ bgcolor: '#CEABB1', color: 'white', '&:hover': { bgcolor: '#b88d93' } }}>
            Save
          </Button>
        )}
      </form>
    </SlideInSidebar>
  );
};

export default FlashcardSetSidebar;