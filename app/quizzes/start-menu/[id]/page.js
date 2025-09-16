"use client";
import { use, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { TextField, FormControlLabel, Checkbox, Button, Typography, Stack } from '@mui/material';
import CustomDropdown from '@/components/ui/CustomDropdown';
import { fetchFlashcards } from '@/lib/utils/flashcardUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export default function StartMenu({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const [cards, setCards] = useState([]);
  const [filterType, setFilterType] = useState('');
  const [filterText, setFilterText] = useState('');
  const [numCards, setNumCards] = useState(0);
  const [shuffle, setShuffle] = useState(true);
  const [title, setTitle] = useState('');

  useEffect(() => {
    const load = async () => {
      const { data } = await fetchFlashcards(id);
      setCards(data || []);
      setNumCards(data?.length || 0);
      const { data: setData } = await supabase
        .from('flashcard_sets')
        .select('title')
        .eq('id', id)
        .single();
      setTitle(setData?.title || '');
    };
    load();
  }, [id]);

  const handleStart = () => {
    const qs = new URLSearchParams();
    qs.set('num', String(numCards));
    qs.set('shuffle', shuffle ? '1' : '0');
    if (filterType && filterText) {
      qs.set('filterType', filterType);
      qs.set('filterText', filterText);
    }
    router.push(`/quizzes/flashcard-study/${id}?${qs.toString()}`);
  };

  return (
    <div className="p-8 pt-24 flex flex-col items-center text-white space-y-6 bg-black min-h-screen">
      <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
        Start Study Session
      </Typography>
      <Typography sx={{ maxWidth: 600, textAlign: 'center', color: 'white' }}>
        Choose how you&apos;d like to study <strong>{title}</strong>. Use the options below to
        filter cards and adjust the session size.
      </Typography>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ width: '100%', maxWidth: 600 }}
      >
        <CustomDropdown
          label="Filter"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          options={[
            { value: '', label: 'None' },
            { value: 'question', label: 'Question contains' },
            { value: 'answer', label: 'Answer contains' },
          ]}
          sx={{ flex: 1 }}
        />
        {filterType && (
          <TextField
            label="Text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            sx={{
              flex: 1,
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
        )}
      </Stack>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ width: '100%', maxWidth: 600, alignItems: 'center' }}
      >
        <TextField
          label="Number of Cards"
          type="number"
          value={numCards}
          onChange={(e) => setNumCards(parseInt(e.target.value, 10))}
          inputProps={{ min: 1, max: cards.length }}
          helperText={`Max ${cards.length}`}
          sx={{
            flex: 1,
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
          label="Shuffle"
          sx={{ color: 'white' }}
        />
      </Stack>
      <Button
        variant="contained"
        onClick={handleStart}
        disabled={cards.length === 0}
        sx={{ bgcolor: '#CEABB1', color: 'black', '&:hover': { bgcolor: '#b88d93' } }}
      >
        Start
      </Button>
    </div>
  );
}