"use client";
import React from 'react';

import { Checkbox, FormControlLabel } from '@mui/material';
import CustomDropdown from '@/components/ui/CustomDropdown';

const dateOptions = [
  { value: 'last_week', label: 'Last week' },
  { value: 'last_month', label: 'Last month' },
  { value: 'last_6_months', label: 'Last 6 months' },
  { value: 'last_year', label: 'Last year' },
  { value: 'all_time', label: 'All time' },
];

const SessionFilters = ({ filters, onChange, topics = [] }) => {
  console.log(topics)
  const handleRangeChange = (val) => {
    onChange({ ...filters, dateRange: val });
  };

  return (
    <div className="flex flex-wrap gap-4 mb-4 items-center">
      <div className="flex flex-wrap gap-2">
        {dateOptions.map((opt) => (
          <FormControlLabel
            key={opt.value}
            control={
              <Checkbox
                checked={filters.dateRange === opt.value}
                onChange={() => handleRangeChange(opt.value)}
                sx={{ color: '#CEABB1', '&.Mui-checked': { color: '#CEABB1' } }}
              />
            }
            label={opt.label}
            sx={{ color: '#CEABB1' }}
          />
        ))}
      </div>
      <FormControlLabel
        control={
          <Checkbox
            checked={filters.pomodoroOnly || false}
            onChange={(e) =>
              onChange({ ...filters, pomodoroOnly: e.target.checked })
            }
            sx={{ color: '#CEABB1', '&.Mui-checked': { color: '#CEABB1' } }}
          />
        }
        label="Only Pomodoro"
        sx={{ color: '#CEABB1' }}
      />
      <CustomDropdown
        label="Topic"
        value={filters.topic_id || ''}
        onChange={(e) => onChange({ ...filters, topic_id: e.target.value })}
        options={topics.map((topic) => ({
          value: topic.topic_id,
          label: topic.name,
        }))}
      />
    </div>
  );
};

export default SessionFilters;