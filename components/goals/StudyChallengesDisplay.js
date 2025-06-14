"use client";

import React, { useState, useEffect } from 'react';
import { 
  Box,
  Stack,
  Paper,
  Typography,
} from '@mui/material';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';

const StudyChallengesDisplay = ({ onSelect, selectedChallengeId, title }) => {
  const [challenges, setChallenges] = useState([]);
  const { user } = useAuth();
  const [error, setError] = useState(null);
<<<<<<< HEAD
  const [selectedChallenge, setSelectedChallenge] = useState(null);
=======
>>>>>>> 7a122e105232bba25b9bd8821199fd1bb42ce807
  const [selectedId, setSelectedId] = useState(selectedChallengeId || null);

  useEffect(() => {
    setSelectedId(selectedChallengeId || null);
  }, [selectedChallengeId]);

  const handleChallengeSelect = (challenge) => {
    setSelectedId(challenge.id);
    if (onSelect) {
      onSelect(challenge);
    }
<<<<<<< HEAD
  }
=======
  };

>>>>>>> 7a122e105232bba25b9bd8821199fd1bb42ce807
  const fetchChallenges = async () => {
    try {
      const { data, error } = await supabase
        .from('study_challenges')
        .select('*')
        .order('difficulty', { ascending: true });

      if (error) throw error;
      setChallenges(data || []);
    } catch (error) {
      setError('Failed to fetch challenges');
    }
  };

  useEffect(() => {
    fetchChallenges();
  }, [user]);

  return (
    <Paper elevation={0} sx={{ p: 2, bgcolor: 'rgba(206, 171, 177, 0.05)' }}>
      <Typography variant="h6" sx={{ color: 'white', mb: 2 }}>{title || 'Up for a challenge?'}</Typography>
      <Stack spacing={2} sx={{ maxHeight: '300px', overflowY: 'auto' }}>
        {challenges.map((challenge) => (
          <Paper
            key={challenge.id}
            onClick={() => handleChallengeSelect(challenge)}
            elevation={0}
            sx={{
              p: 2,
              cursor: 'pointer',
              bgcolor: selectedId === challenge.id ? 'rgba(206, 171, 177, 0.2)' : 'rgba(206, 171, 177, 0.1)',
              border: '1px solid',
              borderColor: selectedId === challenge.id ? '#CEABB1' : 'transparent',
              '&:hover': {
                bgcolor: 'rgba(206, 171, 177, 0.15)',
              },
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
              <Box>
              <Typography variant="h6" sx={{ color: 'white', mb: 2 }}>{title || 'Up for a challenge?'}</Typography>

                <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.7)', mt: 0.5 }}>
                  {challenge.description}
                </Typography>
              </Box>
              <Typography
                variant="caption"
                sx={{
                  px: 1,
                  py: 0.5,
                  borderRadius: '12px',
                  bgcolor: challenge.difficulty === 'extreme' ? 'rgba(239, 68, 68, 0.2)' :
                          challenge.difficulty === 'hard' ? 'rgba(249, 115, 22, 0.2)' :
                          'rgba(34, 197, 94, 0.2)',
                  color: challenge.difficulty === 'extreme' ? '#EF4444' :
                        challenge.difficulty === 'hard' ? '#F97316' :
                        '#22C55E',
                }}
              >
                {challenge.difficulty}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
              <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                Target: {challenge.target_value} hours
              </Typography>
              <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                Timeframe: {challenge.time_frame.replace('_', ' ')}
              </Typography>
            </Stack>
          </Paper>
        ))}
      </Stack>
    </Paper>
  )
}

export default StudyChallengesDisplay;
