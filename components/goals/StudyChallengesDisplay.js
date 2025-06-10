"use client";

import React, { useState, useEffect } from 'react';
import { Box, Stack, Paper, Typography } from '@mui/material';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';

const StudyChallengesDisplay = ({
  selectedChallengeId,
  onSelect,
  title = 'Up for a challenge?'
}) => {
  const [challenges, setChallenges] = useState([]);
  const { user } = useAuth();
  const [error, setError] = useState(null);
  const [selectedChallenge, setSelectedChallenge] = useState(null);

  const handleChallengeSelect = (challenge) => {
    setSelectedChallenge(challenge);
    const today = new Date();
    let endDate = new Date(today);

    switch (challenge.time_frame) {
      case '1_day':
        endDate.setDate(today.getDate() + 1);
        break;
      case '2_days':
        endDate.setDate(today.getDate() + 2);
        break;
      case '7_days':
        endDate.setDate(today.getDate() + 7);
        break;
      case '30_days':
        endDate.setDate(today.getDate() + 30);
        break;
      default:
        endDate.setDate(today.getDate() + 7);
    }

    setFormData(prev => ({
      ...prev,
      title: challenge.title,
      description: challenge.description,
      goal_type: 'challenge',
      target_value: challenge.target_value,
      start_date: formatDateForInput(today.toISOString()),
      end_date: formatDateForInput(endDate.toISOString()),
      challenge_requirements: challenge.requirements
    }));
  };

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
    <Paper elevation={0} sx={{ p: 2, bgcolor: 'rgba(206, 171, 177, 0.1)' }}>
      <Typography variant="h6" sx={{ color: 'white', mb: 2 }}>{title}</Typography>
      {error && (
        <Typography variant="body2" sx={{ color: '#EF4444', mb: 2 }}>{error}</Typography>
      )}
      <Stack spacing={2} sx={{ maxHeight: '300px', overflowY: 'auto' }}>
        {challenges.map((challenge) => (
          <Paper
            key={challenge.id}
            onClick={() => onSelect && onSelect(challenge)}
            elevation={0}
            sx={{
              p: 2,
              cursor: onSelect ? 'pointer' : 'default',
              bgcolor: selectedChallengeId === challenge.id ? 'rgba(206, 171, 177, 0.2)' : 'rgba(206, 171, 177, 0.1)',
              border: '1px solid',
              borderColor: selectedChallengeId === challenge.id ? '#CEABB1' : 'transparent',
              '&:hover': {
                bgcolor: onSelect ? 'rgba(206, 171, 177, 0.15)' : 'rgba(206, 171, 177, 0.1)',
              },
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
              <Box>
                <Typography variant="subtitle1" sx={{ color: 'white', fontWeight: 'medium' }}>
                  {challenge.title}
                </Typography>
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
  );
};

export default StudyChallengesDisplay;
