"use client";
import React from 'react';
import { Checkbox, FormControlLabel } from '@mui/material';
import CustomDropdown from '@/components/ui/CustomDropdown';

type Filters = {
  dateRange: 'last_week' | 'last_month' | 'last_6_months' | 'last_year' | 'all_time';
  pomodoroOnly?: boolean;
  topic_id?: string;
};

type Topic = { topic_id: string; name: string };

type Props = {
  filters: Filters;
  onChange: (next: Filters) => void;
  topics?: Topic[];
};

const dateOptions = [
  { value: 'last_week', label: 'Last week' },
  { value: 'last_month', label: 'Last month' },
  { value: 'last_6_months', label: 'Last 6 months' },
  { value: 'last_year', label: 'Last year' },
  { value: 'all_time', label: 'All time' },
] as const;

const SessionFilters: React.FC<Props> = ({ filters, onChange, topics = [] }) => {
  const handleRangeChange = (val: Filters['dateRange']) => {
    onChange({ ...filters, dateRange: val });
  };

  return (
    <div className="flex flex-col gap-3 mb-4">
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-white text-sm mr-2">Date range:</span>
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
      <div className="flex items-center gap-4">
        <FormControlLabel
          control={
            <Checkbox
              checked={filters.pomodoroOnly || false}
              onChange={(e) => onChange({ ...filters, pomodoroOnly: e.target.checked })}
              sx={{ color: '#CEABB1', '&.Mui-checked': { color: '#CEABB1' } }}
            />
          }
          label="Only Pomodoro"
          sx={{ color: '#CEABB1' }}
        />
        <CustomDropdown
          label="Topic"
          value={filters.topic_id || ''}
          onChange={(e: any) => onChange({ ...filters, topic_id: e.target.value })}
          options={[{ value: '', label: 'All topics' }, ...topics.map((topic) => ({ value: topic.topic_id, label: topic.name }))]}
        />
      </div>
    </div>
  );
};

export default SessionFilters;

