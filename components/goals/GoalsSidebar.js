"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { useTopics } from '@/lib/hooks/useTopics';
import { IconCalendar } from '@tabler/icons-react';
import {
  Box,
  TextField,
  Stack,
  Paper,
  Alert
} from '@mui/material';
import { CustomButton, CustomDropdown, CustomDateField } from '@/components/ui';
import SlideInSidebar from '@/components/SlideInSidebar';
import StudyChallengesDisplay from '@/components/goals/StudyChallengesDisplay';
import { LoadingIndicator } from '@/components/ui';

const GoalsSidebar = ({ isOpen, onClose, onSave, editingGoal, preselectedChallenge }) => {
  const { user } = useAuth();
  const { topics, error } = useTopics(user);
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
    challenge_requirements: '',
    ...editingGoal
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formattedData = {
      ...formData,
      start_date: formData.start_date ? new Date(formData.start_date).toISOString() : null,
      end_date: formData.end_date ? new Date(formData.end_date).toISOString() : null
    };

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

    setSaving(true);
    await onSave(formattedData);
    setSaving(false);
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

  const handleDateFieldChange = (field) => (newDate) => {
    const iso = newDate?.isValid?.() ? newDate.toISOString() : '';
    setFormData((prev) => ({ ...prev, [field]: iso }));
  };

  useEffect(() => {
    if (preselectedChallenge) {
      handleChallengeSelect(preselectedChallenge);
    }
  }, [preselectedChallenge]);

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

          <CustomDropdown
            label="Goal Type"
            value={formData.goal_type}
            onChange={handleGoalTypeChange}
            options={[
              { value: 'weekly_hours', label: 'Weekly Study Hours (per week)' },
              { value: 'daily_hours', label: 'Daily Study Hours (per day)' },
              { value: 'streak', label: 'Study Streak' },
              { value: 'topic_mastery', label: 'Topic Mastery' },
              { value: 'challenge', label: 'Study Challenge' },
            ]}
          />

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

          <CustomDateField
            label="Start Date"
            value={formData.start_date}
            onChange={handleDateFieldChange('start_date')}
            required
            fullWidth
          />

          {(formData.goal_type === 'challenge' || formData.goal_type === 'topic_mastery') && (
            <CustomDateField
              label="End Date"
              value={formData.end_date}
              onChange={handleDateFieldChange('end_date')}
              fullWidth
            />
          )}

          <CustomDropdown
            label="Status"
            value={formData.goal_status}
            onChange={(e) => setFormData(prev => ({ ...prev, goal_status: e.target.value }))}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'completed', label: 'Completed' },
              { value: 'paused', label: 'Paused' },
            ]}
          />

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
              <CustomDropdown
                label="Topic/Subject"
                value={formData.topic}
                onChange={(e) => setFormData(prev => ({ ...prev, topic: e.target.value }))}
                options={[{ value: '', label: 'Select a topic' }, ...topics.map(t => ({ value: t.id, label: t.name }))]}
              />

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

          {formData.goal_type === 'challenge' && (
            <StudyChallengesDisplay
              title="Select a Challenge"
              selectedChallengeId={selectedChallenge?.id}
              onSelect={handleChallengeSelect}
            />
          )}

          <CustomButton
            type="submit"
            startIcon={<IconCalendar size={20} />}
            fullWidth
            sx={{ py: 1.5, bgcolor: '#CEABB1', color: 'black' }}
            disabled={saving}
          >
            {saving ? <LoadingIndicator /> : editingGoal ? "Update Goal" : "Create Goal"}
          </CustomButton>
        </Stack>
      </Box>
    </SlideInSidebar>
  );
};

export default GoalsSidebar; 