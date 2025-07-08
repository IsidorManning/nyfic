"use client";
import { useState } from 'react';
import {
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button
} from '@mui/material';
import SlideInSidebar from '@/components/SlideInSidebar';
import { useTopics } from '@/lib/hooks/useTopics';
import { useAuth } from '@/lib/AuthContext';

const FlashcardSetSidebar = ({ isOpen, onClose, onSave }) => {
  const { user } = useAuth();
  const { topics } = useTopics(user);
  const [title, setTitle] = useState('');
  const [topicId, setTopicId] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ title, topic_id: topicId });
    setTitle('');
    setTopicId('');
  };

  return (
    <SlideInSidebar isOpen={isOpen} onClose={onClose} title="New Flashcard Set">
      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        <TextField
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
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
        <FormControl fullWidth>
          <InputLabel id="topic-label" sx={{ color: 'white' }}>Topic</InputLabel>
          <Select
            labelId="topic-label"
            value={topicId}
            label="Topic"
            onChange={(e) => setTopicId(e.target.value)}
            sx={{ color: 'white', '.MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' } }}
          >
            <MenuItem value="">
              <em>None</em>
            </MenuItem>
            {topics.map((topic) => (
              <MenuItem key={topic.id} value={topic.id}>{topic.name}</MenuItem>
            ))}
          </Select>
        </FormControl>
        <Button type="submit" variant="contained" sx={{ bgcolor: '#CEABB1', color: 'white', '&:hover': { bgcolor: '#b88d93' } }}>
          Save
        </Button>
      </form>
    </SlideInSidebar>
  );
};

export default FlashcardSetSidebar;