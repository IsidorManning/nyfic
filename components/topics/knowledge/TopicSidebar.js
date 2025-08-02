"use client"
import { useState, useRef } from 'react';
import {
  Box,
  Typography,
  Stack,
  Paper,
  TextField,
  FormControl,
} from '@mui/material';
import { CustomButton, CustomDropdown, CustomDateField } from '@/components/ui';
import FieldSelector from './FieldSelector';
import KnowledgeAspect from './KnowledgeAspect';
import ResourceItem from './ResourceItem';
import SlideInSidebar from '@/components/SlideInSidebar';
import { LoadingIndicator } from '@/components/ui';

const TopicSidebar = ({ isOpen, onClose, onSave, error }) => {
  const formRef = useRef(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    field: '',
    status: 'not_started',
    theoretical: 1,
    practical: 1,
    problem_solving: 1,
    recent_practice: 1,
    resources: [],
    notes: '',
    end_date: '',
  });

  const [newResource, setNewResource] = useState({ title: '', type: '', url: '' });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const dataToSave = {
      ...formData,
      end_date: formData.end_date ? new Date(formData.end_date).toISOString() : null,
    };
    setSaving(true);
    await onSave(dataToSave);
    setSaving(false);
    setFormData({
      name: '',
      description: '',
      field: '',
      status: 'not_started',
      theoretical: 1,
      practical: 1,
      problem_solving: 1,
      recent_practice: 1,
      resources: [],
      notes: '',
      end_date: '',
    });
  };

  const addResource = () => {
    if (newResource.title && newResource.type) {
      setFormData({
        ...formData,
        resources: [...formData.resources, { ...newResource, id: Date.now() }]
      });
      setNewResource({ title: '', type: '', url: '' });
    }
  };

  const handleDateChange = (newDate) => {
    const iso = newDate?.isValid?.() ? newDate.toISOString() : '';
    setFormData((prev) => ({
      ...prev,
      end_date: iso,
    }));
  };

  return (
    <SlideInSidebar
      isOpen={isOpen}
      onClose={onClose}
      title="Add New Topic"
    >
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ p: 2 }}
        ref={formRef}
      >
        <Stack spacing={3}>
          <TextField
            label="Topic Name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            fullWidth
            variant="outlined"
            sx={{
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
            }}
          />

          <TextField
            label="Description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            multiline
            rows={3}
            fullWidth
            variant="outlined"
            sx={{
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
            }}
          />

          <FormControl fullWidth>
            <FieldSelector
              value={formData.field}
              onChange={(field) => setFormData({ ...formData, field })}
              label="Field of Study"
            />
          </FormControl>

          <CustomDropdown
            label="Learning Status"
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            options={[
              { value: 'not_started', label: 'Not Started' },
              { value: 'in_progress', label: 'In Progress' },
              { value: 'reviewing', label: 'Reviewing' },
              { value: 'mastered', label: 'Mastered' },
            ]}
          />

          <CustomDateField
            label="Target End Date"
            value={formData.end_date}
            onChange={handleDateChange}
            fullWidth
          />

          <Paper elevation={0} sx={{ p: 2, bgcolor: 'rgba(206, 171, 177, 0.1)' }}>
            <Typography variant="h6" sx={{ color: 'white', mb: 2 }}>Knowledge Assessment</Typography>
            <Stack spacing={2}>
              <KnowledgeAspect
                label="Theoretical Understanding"
                value={formData.theoretical}
                onChange={(value) => setFormData({ ...formData, theoretical: value })}
              />
              <KnowledgeAspect
                label="Practical Application"
                value={formData.practical}
                onChange={(value) => setFormData({ ...formData, practical: value })}
              />
              <KnowledgeAspect
                label="Problem-Solving Ability"
                value={formData.problem_solving}
                onChange={(value) => setFormData({ ...formData, problem_solving: value })}
              />
              <KnowledgeAspect
                label="Recent Practice"
                value={formData.recent_practice}
                onChange={(value) => setFormData({ ...formData, recent_practice: value })}
              />
            </Stack>
          </Paper>

          <Paper elevation={0} sx={{ p: 2, bgcolor: 'rgba(206, 171, 177, 0.1)' }}>
            <Typography variant="h6" sx={{ color: 'white', mb: 2 }}>Learning Resources</Typography>
            <Stack spacing={2}>
              {formData.resources.map((resource) => (
                <ResourceItem
                  key={resource.id}
                  resource={resource}
                  onDelete={(id) => setFormData({
                    ...formData,
                    resources: formData.resources.filter(r => r.id !== id)
                  })}
                />
              ))}
              <Stack direction="row" spacing={2}>
                <TextField
                  placeholder="Resource title"
                  value={newResource.title}
                  onChange={(e) => setNewResource({ ...newResource, title: e.target.value })}
                  fullWidth
                  variant="outlined"
                  size="small"
                  sx={{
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
                  }}
                />
                <CustomDropdown
                  value={newResource.type}
                  onChange={(e) => setNewResource({ ...newResource, type: e.target.value })}
                  size="small"
                  options={[
                    { value: '', label: 'Type' },
                    { value: 'Book', label: 'Book' },
                    { value: 'Course', label: 'Course' },
                    { value: 'Paper', label: 'Paper' },
                    { value: 'Video', label: 'Video' },
                    { value: 'Other', label: 'Other' },
                  ]}
                  sx={{ minWidth: 120 }}
                />
                <CustomButton onClick={addResource} sx={{ px: 2 }}>Add</CustomButton>
              </Stack>
            </Stack>
          </Paper>

          <TextField
            label="Notes"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            multiline
            rows={3}
            fullWidth
            variant="outlined"
            placeholder="Add any notes about this topic..."
            sx={{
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
            }}
          />

          <CustomButton type="submit" fullWidth sx={{ py: 1.5, bgcolor: '#CEABB1', color: 'black' }} disabled={saving}>
            {saving ? <LoadingIndicator /> : 'Add Topic'}
          </CustomButton>
          {error && (
            <Typography color="error">{error}</Typography>
          )}
        </Stack>
      </Box>
    </SlideInSidebar>
  );
};

export default TopicSidebar; 