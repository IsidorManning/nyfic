"use client";

import { useState, useEffect } from 'react';
import { IconClock } from '@tabler/icons-react';
import {
  Button,
  Box,
  Stack,
  Paper
} from '@mui/material';
import SessionPanelContainer from '@/components/sessions/SessionPanelContainer';
import CustomTooltip from '@/components/CustomTooltip';
import { CustomTextField } from '../ui';

const PomodoroSettings = ({
  isOpen,
  onClose,
  settings,
  onSettingsChange,
  onStart,
  variant = 'sidebar',
}) => {
  const [localSettings, setLocalSettings] = useState(settings);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleChange = (field, value) => {
    // Handle empty or NaN values
    const parsedValue = value === '' ? '' : parseInt(value);
    if (isNaN(parsedValue) && value !== '') return; // Don't update if NaN (except for empty string)

    const newSettings = { ...localSettings, [field]: parsedValue };
    setLocalSettings(newSettings);
    onSettingsChange(newSettings);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onStart();
  };

  return (
    <SessionPanelContainer
      isOpen={isOpen}
      onClose={onClose}
      title="Pomodoro Settings"
      variant={variant}
      width="w-full md:w-[420px]"
    >
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ p: 2 }}
      >
        <Stack spacing={3}>
          <Paper elevation={0} sx={{ p: 2, bgcolor: 'rgba(206, 171, 177, 0.1)' }}>
            <Stack spacing={3}>
              <CustomTooltip title="Set how long you want to study before taking a break">
                <CustomTextField
                  label="Study Duration (minutes)"
                  type="number"
                  value={localSettings.studyDuration}
                  onChange={(e) => handleChange('studyDuration', e.target.value)}
                  fullWidth
                  variant="outlined"
                />
              </CustomTooltip>

              <CustomTooltip title="Short breaks between study sessions to refresh your mind">
                <CustomTextField
                  label="Short Break Duration (minutes)"
                  type="number"
                  value={localSettings.shortBreakDuration}
                  onChange={(e) => handleChange('shortBreakDuration', e.target.value)}
                  fullWidth
                  variant="outlined"
                />
              </CustomTooltip>

              <CustomTooltip title="Longer breaks after completing multiple study sessions">
                <CustomTextField
                  label="Long Break Duration (minutes)"
                  type="number"
                  value={localSettings.longBreakDuration}
                  onChange={(e) => handleChange('longBreakDuration', e.target.value)}
                  fullWidth
                  variant="outlined"
                />
              </CustomTooltip>

              <CustomTooltip title="Number of study sessions before taking a long break">
                <CustomTextField
                  label="Number of Cycles"
                  type="number"
                  value={localSettings.cycles}
                  onChange={(e) => handleChange('cycles', e.target.value)}
                  fullWidth
                  variant="outlined"
                />
              </CustomTooltip>
            </Stack>
          </Paper>

          <Button
            type="submit"
            variant="contained"
            startIcon={<IconClock size={20} />}
            fullWidth
            sx={{
              bgcolor: '#CEABB1',
              '&:hover': { bgcolor: '#CEABB1', opacity: 0.9 },
              py: 1.5,
            }}
          >
            Start Pomodoro Session
          </Button>
        </Stack>
      </Box>
    </SessionPanelContainer>
  );
};

export default PomodoroSettings;
