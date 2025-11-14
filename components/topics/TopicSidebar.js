"use client";

import { useEffect, useState } from 'react';
import { Box, Stack } from '@mui/material';
import {
  CustomButton,
  CustomDropdown,
  CustomDateField,
  CustomTextField,
  CustomSlider,
  CustomTypography,
  CustomDivider,
} from '@/components/ui';
import SlideInSidebar from '@/components/SlideInSidebar';
import FieldSelector from './FieldSelector';

const ACCENT_MAP = {
  pink: '#F2BDC6',
  blue: '#93C5FD',
  mint: '#6EE7B7',
  yellow: '#FCD34D',
  violet: '#C4B5FD',
  amber: '#FBBF24',
};

const COLOR_OPTIONS = Object.keys(ACCENT_MAP);

const DEFAULT_FORM = {
  name: '',
  description: '',
  field: '',
  status: 'not_started',
  target_end_date: '',
  notes: '',
  knowledge_level: 5,
  emoji: '',
  accent_color: 'pink',
  tags: [],
  weekly_target_minutes: '',
};

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'mastered', label: 'Completed' },
];

const toFormState = (topic) => {
  if (!topic) return DEFAULT_FORM;
  const theoretical = Number(topic.theoretical ?? 0);
  const practical = Number(topic.practical ?? 0);
  const problem = Number(topic.problem_solving ?? 0);
  const recent = Number(topic.recent_practice ?? 0);
  const avg = (theoretical + practical + problem + recent) / 4 || 5;
  return {
    name: topic.name ?? '',
    description: topic.description ?? '',
    field: topic.field ?? '',
    status: topic.status ?? 'not_started',
    target_end_date: topic.end_date ?? '',
    notes: topic.notes ?? '',
    knowledge_level: Number.isFinite(avg) ? Math.round(avg) : 5,
    emoji: topic.emoji ?? '',
    accent_color: topic.accent_color ?? 'pink',
    tags: Array.isArray(topic.tags) ? topic.tags : [],
    weekly_target_minutes: topic.weekly_target_minutes ?? '',
  };
};

const TopicSidebar = ({
  isOpen,
  onClose,
  mode = 'create',
  initialValues = null,
  onSubmit,
  onDelete,
  error,
}) => {
  const [formData, setFormData] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    if (!isOpen && mode === 'create') {
      setFormData(DEFAULT_FORM);
      setTagInput('');
      return;
    }
    const state = initialValues ? toFormState(initialValues) : DEFAULT_FORM;
    setFormData(state);
    setTagInput('');
  }, [initialValues, mode, isOpen]);

  const title = mode === 'create' ? 'Add New Topic' : 'Edit Topic';
  const primaryLabel = mode === 'create' ? 'Add Topic' : 'Save Changes';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    await onSubmit?.({
      ...formData,
      weekly_target_minutes:
        formData.weekly_target_minutes === '' ? null : Number(formData.weekly_target_minutes),
    });
    setSaving(false);
    if (mode === 'create') {
      setFormData(DEFAULT_FORM);
      setTagInput('');
    }
  };

  const handleDelete = async () => {
    await onDelete?.();
  };

  const handleAddTag = () => {
    const next = tagInput.trim();
    if (!next || formData.tags.length >= 3 || formData.tags.includes(next)) return;
    setFormData((prev) => ({ ...prev, tags: [...prev.tags, next] }));
    setTagInput('');
  };

  const handleTagKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleAddTag();
    }
  };

  const handleRemoveTag = (tag) => {
    setFormData((prev) => ({ ...prev, tags: prev.tags.filter((item) => item !== tag) }));
  };

  return (
    <SlideInSidebar isOpen={isOpen} onClose={onClose} title={title}>
      <Box component="form" onSubmit={handleSubmit} sx={{ p: 2 }}>
        <Stack spacing={3}>
          <CustomDivider label="Basics" />

          <CustomTextField
            label="Topic name"
            value={formData.name}
            onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
            required
          />

          <CustomTextField
            label="Description"
            value={formData.description}
            onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
            multiline
            rows={3}
          />

          <FieldSelector
            value={formData.field}
            onChange={(field) => setFormData((prev) => ({ ...prev, field }))}
            label="Field / category"
          />

          <CustomDropdown
            label="Learning status"
            value={formData.status}
            onChange={(event) => setFormData((prev) => ({ ...prev, status: event.target.value }))}
            options={STATUS_OPTIONS}
          />

          <CustomDateField
            label="Target end date"
            value={formData.target_end_date}
            onChange={(dayjsValue) => {
              const iso = dayjsValue?.isValid?.() ? dayjsValue.toISOString() : '';
              setFormData((prev) => ({ ...prev, target_end_date: iso }));
            }}
            fullWidth
          />

          <CustomTextField
            label="Notes"
            value={formData.notes}
            onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
            multiline
            rows={3}
          />

          <div>
            <CustomTypography variant="subtitle2" sx={{ mb: 1 }}>
              Knowledge level
            </CustomTypography>
            <CustomSlider
              min={1}
              max={10}
              step={1}
              value={formData.knowledge_level}
              onChange={(_, value) =>
                setFormData((prev) => ({ ...prev, knowledge_level: Array.isArray(value) ? value[0] : value }))
              }
              valueLabelDisplay="auto"
            />
          </div>

          <CustomDivider label="Customization" />

          <Stack spacing={2}>
            <CustomTextField
              label="Emoji icon"
              value={formData.emoji}
              onChange={(e) => setFormData((prev) => ({ ...prev, emoji: e.target.value.slice(0, 2) }))}
              placeholder="e.g. 📚"
            />

            <div>
              <CustomTypography variant="caption" sx={{ color: 'text.secondary', textTransform: 'uppercase' }}>
                Accent color
              </CustomTypography>
              <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                {COLOR_OPTIONS.map((color) => (
                  <Box
                    key={color}
                    onClick={() => setFormData((prev) => ({ ...prev, accent_color: color }))}
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      cursor: 'pointer',
                      border: formData.accent_color === color ? '2px solid white' : '2px solid transparent',
                      backgroundColor: ACCENT_MAP[color],
                    }}
                  />
                ))}
              </Box>
            </div>

            <div>
              <CustomTypography variant="caption" sx={{ color: 'text.secondary', textTransform: 'uppercase' }}>
                Tags (max 3)
              </CustomTypography>
              <CustomTextField
                placeholder="Press Enter to add tag"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
              />
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
                {formData.tags.map((tag) => (
                  <Box
                    key={tag}
                    onClick={() => handleRemoveTag(tag)}
                    sx={{
                      px: 1.5,
                      py: 0.4,
                      borderRadius: 999,
                      fontSize: 12,
                      backgroundColor: 'rgba(255,255,255,0.08)',
                      cursor: 'pointer',
                    }}
                  >
                    {tag}
                  </Box>
                ))}
              </Box>
            </div>

            <CustomTextField
              label="Weekly target (minutes)"
              type="number"
              value={formData.weekly_target_minutes}
              onChange={(e) => setFormData((prev) => ({ ...prev, weekly_target_minutes: e.target.value }))}
              placeholder="e.g. 180"
            />
          </Stack>

          {error ? (
            <CustomTypography color="error" variant="body2">
              {error}
            </CustomTypography>
          ) : null}

          <Stack direction="row" spacing={2}>
            <CustomButton type="submit" fullWidth disabled={saving} sx={{ bgcolor: '#CEABB1', color: 'black' }}>
              {primaryLabel}
            </CustomButton>
            {mode === 'edit' && onDelete ? (
              <CustomButton
                fullWidth
                variant="outlined"
                onClick={handleDelete}
                sx={{ borderColor: 'rgba(255,0,0,0.5)', color: 'white' }}
              >
                Delete
              </CustomButton>
            ) : null}
          </Stack>
        </Stack>
      </Box>
    </SlideInSidebar>
  );
};

export default TopicSidebar;
