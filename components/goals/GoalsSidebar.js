"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { IconCalendar } from '@tabler/icons-react';
import { 
  Box,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Stack,
  Paper,
  Typography,
  Alert
} from '@mui/material';
import SlideInSidebar from '@/components/SlideInSidebar';

const GoalsSidebar = ({ isOpen, onClose, onSave, editingGoal }) => {
  const { user } = useAuth();
  const [topics, setTopics] = useState([]);
  const [error, setError] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [selectedChallenge, setSelectedChallenge] = useState(null);

  const formatDateForInput = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toISOString().split('T')[0];
  };

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    goal_type: 'weekly_hours',
    target_value: '',
    start_date: formatDateForInput(new Date().toISOString()),
    end_date: '',
    goal_status: 'active',
    streak_target: '',
    topic: '',
    topic_hours_theoretical: 0,
    topic_hours_practical: 0,
    topic_hours_problem_solving: 0,
    habit_frequency: '',
    challenge_requirements: '',
    ...editingGoal
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const formattedData = {
      ...formData,
      start_date: formData.start_date ? new Date(formData.start_date).toISOString() : null,
      end_date: formData.end_date ? new Date(formData.end_date).toISOString() : null
    };

    if (formData.goal_type !== 'habit') {
      delete formattedData.habit_frequency;
    }
    if (formData.goal_type !== 'streak') {
      delete formattedData.streak_target;
    }
    if (formData.goal_type !== 'topic_mastery') {
      delete formattedData.topic;
      delete formattedData.topic_hours_theoretical;
      delete formattedData.topic_hours_practical;
      delete formattedData.topic_hours_problem_solving;
    }
    if (formData.goal_type !== 'challenge') {
      delete formattedData.challenge_requirements;
    }

    onSave(formattedData);
  };

  const handleGoalTypeChange = (e) => {
    const newType = e.target.value;
    const today = new Date();
    let endDate = '';

    const resetFields = {
      streak_target: '',
      topic: '',
      topic_hours_theoretical: 0,
      topic_hours_practical: 0,
      topic_hours_problem_solving: 0,
      habit_frequency: '',
      challenge_requirements: ''
    };

    if (newType === 'daily_hours') {
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      endDate = formatDateForInput(tomorrow.toISOString());
    } else if (newType === 'weekly_hours') {
      const nextWeek = new Date(today);
      nextWeek.setDate(nextWeek.getDate() + 7);
      endDate = formatDateForInput(nextWeek.toISOString());
    }

    setFormData(prev => ({
      ...prev,
      ...resetFields,
      goal_type: newType,
      end_date: endDate
    }));
  };

  const fetchTopics = async () => {
    if (!user) return;

    try {
      setError(null);
      const { data, error } = await supabase
        .from('topics')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;
      setTopics(data || []);
    } catch (error) {
      setError(error.message || 'Failed to fetch topics');
    }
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
    fetchTopics();
    fetchChallenges();
  }, [user]);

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

  const textFieldStyles = {
    '& .MuiOutlinedInput-root': {
      '& fieldset': { borderColor: '#CEABB1' },
      '&:hover fieldset': { borderColor: '#CEABB1' },
      '&.Mui-focused fieldset': { borderColor: '#CEABB1' },
      bgcolor: 'black',
    },
    '& .MuiInputLabel-root': { 
      color: 'white',
      '&.Mui-focused': {
        color: '#CEABB1',
      },
      '&.MuiFormLabel-filled': {
        color: 'white',
      },
    },
    '& .MuiInputBase-input': { color: 'white' },
    '& .MuiInputLabel-shrink': {
      bgcolor: 'transparent',
    },
  };

  const selectStyles = {
    color: 'white',
    bgcolor: 'black',
    '& .MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' },
    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' },
    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' },
    '& .MuiSvgIcon-root': { color: 'white' },
  };

  const menuProps = {
    PaperProps: {
      sx: {
        bgcolor: 'black',
        color: 'white',
        '& .MuiMenuItem-root': {
          color: 'white',
          '&:hover': {
            bgcolor: 'rgba(206, 171, 177, 0.1)',
          },
          '&.Mui-selected': {
            bgcolor: 'rgba(206, 171, 177, 0.2)',
          },
        },
      },
    },
  };

  return (
    <SlideInSidebar
      isOpen={isOpen}
      onClose={onClose}
      title={editingGoal ? "Edit Goal" : "Create Goal"}
    >
      <Box 
        component="form" 
        onSubmit={handleSubmit} 
        sx={{ p: 2 }}
      >
        <Stack spacing={3}>
          {error && (
            <Alert severity="error" sx={{ bgcolor: 'rgba(211, 47, 47, 0.1)', color: '#EF5350' }}>
              {error}
            </Alert>
          )}

          <TextField
            label="Title"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            required
            fullWidth
            variant="outlined"
            sx={textFieldStyles}
          />

          <TextField
            label="Description"
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            multiline
            rows={3}
            fullWidth
            variant="outlined"
            sx={textFieldStyles}
          />

          <FormControl fullWidth>
            <InputLabel sx={{ color: 'white' }}>Goal Type</InputLabel>
            <Select
              value={formData.goal_type}
              onChange={handleGoalTypeChange}
              label="Goal Type"
              sx={selectStyles}
              MenuProps={menuProps}
            >
              <MenuItem value="weekly_hours">Weekly Study Hours</MenuItem>
              <MenuItem value="daily_hours">Daily Study Hours</MenuItem>
              <MenuItem value="streak">Study Streak</MenuItem>
              <MenuItem value="topic_mastery">Topic Mastery</MenuItem>
              <MenuItem value="challenge">Study Challenge</MenuItem>
              <MenuItem value="habit">Habit Formation</MenuItem>
            </Select>
          </FormControl>

          <TextField
            label="Target Value"
            type="number"
            value={formData.target_value}
            onChange={(e) => setFormData(prev => ({ ...prev, target_value: e.target.value }))}
            required
            fullWidth
            variant="outlined"
            sx={textFieldStyles}
          />

          <TextField
            label="Start Date"
            type="date"
            value={formData.start_date}
            onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
            required
            fullWidth
            variant="outlined"
            InputLabelProps={{ shrink: true }}
            sx={textFieldStyles}
          />

          {(formData.goal_type === 'challenge' || formData.goal_type === 'topic_mastery') && (
            <TextField
              label="End Date"
              type="date"
              value={formData.end_date}
              onChange={(e) => setFormData(prev => ({ ...prev, end_date: e.target.value }))}
              fullWidth
              variant="outlined"
              InputLabelProps={{ shrink: true }}
              sx={textFieldStyles}
            />
          )}

          <FormControl fullWidth>
            <InputLabel sx={{ color: 'white' }}>Status</InputLabel>
            <Select
              value={formData.goal_status}
              onChange={(e) => setFormData(prev => ({ ...prev, goal_status: e.target.value }))}
              label="Status"
              sx={selectStyles}
              MenuProps={menuProps}
            >
              <MenuItem value="active">Active</MenuItem>
              <MenuItem value="completed">Completed</MenuItem>
              <MenuItem value="paused">Paused</MenuItem>
            </Select>
          </FormControl>

          {formData.goal_type === 'streak' && (
            <TextField
              label="Target Streak (days)"
              type="number"
              value={formData.streak_target}
              onChange={(e) => setFormData(prev => ({ ...prev, streak_target: e.target.value }))}
              fullWidth
              variant="outlined"
              inputProps={{ min: 1 }}
              sx={textFieldStyles}
            />
          )}

          {formData.goal_type === 'topic_mastery' && (
            <>
              <FormControl fullWidth>
                <InputLabel sx={{ color: 'white' }}>Topic/Subject</InputLabel>
                <Select
                  value={formData.topic}
                  onChange={(e) => setFormData(prev => ({ ...prev, topic: e.target.value }))}
                  label="Topic/Subject"
                  sx={selectStyles}
                  MenuProps={menuProps}
                >
                  <MenuItem value="">Select a topic</MenuItem>
                  {topics.map(topic => (
                    <MenuItem key={topic.id} value={topic.id}>
                      {topic.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Paper elevation={0} sx={{ p: 2, bgcolor: 'rgba(206, 171, 177, 0.1)' }}>
                <Stack spacing={2}>
                  <TextField
                    label="Theoretical Study Hours"
                    type="number"
                    value={formData.topic_hours_theoretical}
                    onChange={(e) => setFormData(prev => ({ ...prev, topic_hours_theoretical: parseInt(e.target.value) || 0 }))}
                    fullWidth
                    variant="outlined"
                    inputProps={{ min: 0 }}
                    sx={textFieldStyles}
                  />

                  <TextField
                    label="Practical Study Hours"
                    type="number"
                    value={formData.topic_hours_practical}
                    onChange={(e) => setFormData(prev => ({ ...prev, topic_hours_practical: parseInt(e.target.value) || 0 }))}
                    fullWidth
                    variant="outlined"
                    inputProps={{ min: 0 }}
                    sx={textFieldStyles}
                  />

                  <TextField
                    label="Problem Solving Hours"
                    type="number"
                    value={formData.topic_hours_problem_solving}
                    onChange={(e) => setFormData(prev => ({ ...prev, topic_hours_problem_solving: parseInt(e.target.value) || 0 }))}
                    fullWidth
                    variant="outlined"
                    inputProps={{ min: 0 }}
                    sx={textFieldStyles}
                  />
                </Stack>
              </Paper>
            </>
          )}

          {formData.goal_type === 'habit' && (
            <FormControl fullWidth>
              <InputLabel sx={{ color: 'white' }}>Study Frequency</InputLabel>
              <Select
                value={formData.habit_frequency}
                onChange={(e) => setFormData(prev => ({ ...prev, habit_frequency: e.target.value }))}
                label="Study Frequency"
                sx={selectStyles}
                MenuProps={menuProps}
              >
                <MenuItem value="daily">Daily</MenuItem>
                <MenuItem value="weekdays">Weekdays</MenuItem>
                <MenuItem value="weekends">Weekends</MenuItem>
                <MenuItem value="alternate">Alternate Days</MenuItem>
              </Select>
            </FormControl>
          )}

          {formData.goal_type === 'challenge' && (
            <Paper elevation={0} sx={{ p: 2, bgcolor: 'rgba(206, 171, 177, 0.1)' }}>
              <Typography variant="h6" sx={{ color: 'white', mb: 2 }}>Select a Challenge</Typography>
              <Stack spacing={2} sx={{ maxHeight: '300px', overflowY: 'auto' }}>
                {challenges.map((challenge) => (
                  <Paper
                    key={challenge.id}
                    onClick={() => handleChallengeSelect(challenge)}
                    elevation={0}
                    sx={{
                      p: 2,
                      cursor: 'pointer',
                      bgcolor: selectedChallenge?.id === challenge.id ? 'rgba(206, 171, 177, 0.2)' : 'rgba(206, 171, 177, 0.1)',
                      border: '1px solid',
                      borderColor: selectedChallenge?.id === challenge.id ? '#CEABB1' : 'transparent',
                      '&:hover': {
                        bgcolor: 'rgba(206, 171, 177, 0.15)',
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
          )}

          <Button
            type="submit"
            variant="contained"
            startIcon={<IconCalendar size={20} />}
            fullWidth
            sx={{
              bgcolor: '#CEABB1',
              '&:hover': { bgcolor: '#CEABB1', opacity: 0.9 },
              py: 1.5,
            }}
          >
            {editingGoal ? "Update Goal" : "Create Goal"}
          </Button>
        </Stack>
      </Box>
    </SlideInSidebar>
  );
};

export default GoalsSidebar; 