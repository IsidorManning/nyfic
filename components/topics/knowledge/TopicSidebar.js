"use client"
import { useState, useRef } from 'react';
import { 
  TextField, 
  FormControl, 
  InputLabel, 
  Select, 
  MenuItem, 
  Button,
  Box,
  Typography,
  Stack,
  Paper
} from '@mui/material';
import FieldSelector from './FieldSelector';
import KnowledgeAspect from './KnowledgeAspect';
import ResourceItem from './ResourceItem';
import SlideInSidebar from '@/components/SlideInSidebar';

const TopicSidebar = ({ isOpen, onClose, onSave }) => {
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

  const handleSubmit = (e) => {
    e.preventDefault();
    const dataToSave = {
      ...formData,
      end_date: formData.end_date ? new Date(formData.end_date).toISOString() : null,
    };
    onSave(dataToSave);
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

          <FormControl fullWidth>
            <InputLabel id="status-label" sx={{ 
              color: 'white',
              '&.Mui-focused': {
                color: '#CEABB1',
              },
              '&.MuiFormLabel-filled': {
                color: 'white',
              },
            }}>Learning Status</InputLabel>
            <Select
              labelId="status-label"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              label="Learning Status"
              sx={{
                color: 'white',
                bgcolor: 'black',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' },
                '& .MuiSvgIcon-root': { color: 'white' },
              }}
              MenuProps={{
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
              }}
            >
              <MenuItem value="not_started">Not Started</MenuItem>
              <MenuItem value="in_progress">In Progress</MenuItem>
              <MenuItem value="reviewing">Reviewing</MenuItem>
              <MenuItem value="mastered">Mastered</MenuItem>
            </Select>
          </FormControl>

          <TextField
            label="Target End Date"
            type="date"
            value={formData.end_date}
            onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
            fullWidth
            variant="outlined"
            InputLabelProps={{ shrink: true }}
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
                <FormControl sx={{ minWidth: 120 }} size="small">
                  <Select
                    value={newResource.type}
                    onChange={(e) => setNewResource({ ...newResource, type: e.target.value })}
                    displayEmpty
                    sx={{
                      color: 'white',
                      bgcolor: 'black',
                      '& .MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' },
                      '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' },
                      '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' },
                      '& .MuiSvgIcon-root': { color: 'white' },
                    }}
                    MenuProps={{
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
                    }}
                  >
                    <MenuItem value="">Type</MenuItem>
                    <MenuItem value="Book">Book</MenuItem>
                    <MenuItem value="Course">Course</MenuItem>
                    <MenuItem value="Paper">Paper</MenuItem>
                    <MenuItem value="Video">Video</MenuItem>
                    <MenuItem value="Other">Other</MenuItem>
                  </Select>
                </FormControl>
                <Button
                  variant="contained"
                  onClick={addResource}
                  sx={{
                    bgcolor: '#CEABB1',
                    '&:hover': { bgcolor: '#CEABB1', opacity: 0.9 },
                  }}
                >
                  Add
                </Button>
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

          <Button
            type="submit"
            variant="contained"
            fullWidth
            sx={{
              bgcolor: '#CEABB1',
              '&:hover': { bgcolor: '#CEABB1', opacity: 0.9 },
              py: 1.5,
            }}
          >
            Add Topic
          </Button>
        </Stack>
      </Box>
    </SlideInSidebar>
  );
};

export default TopicSidebar; 