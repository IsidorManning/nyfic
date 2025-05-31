"use client"
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { 
  IconPlus, 
  IconFilter,
} from '@tabler/icons-react';
import { Button, Menu, MenuItem, IconButton } from '@mui/material';
import TopicSidebar from '@/components/topics/knowledge/TopicSidebar';
import FieldSection from '@/components/topics/knowledge/FieldSection';
import TopicOverview from '@/components/topics/knowledge/TopicOverview';
import AnalysisLink from '@/components/AnalysisLink';
import CustomTooltip from '@/components/CustomTooltip';

export default function TopicsKnowledgePage() {
  const { user } = useAuth();
  const [topics, setTopics] = useState([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sortAnchorEl, setSortAnchorEl] = useState(null);
  const [sortConfig, setSortConfig] = useState({
    field: 'created_at',
    direction: 'desc'
  });

  useEffect(() => {
    if (user) {
      fetchTopics();
    }
  }, [user]);

  const fetchTopics = async () => {
    try {
      const { data, error } = await supabase
        .from('topics')
        .select('*')
        .eq('user_id', user.id)
        .order(sortConfig.field, { ascending: sortConfig.direction === 'asc' });

      if (error) throw error;
      setTopics(data || []);
    } catch (error) {
      console.error('Error fetching topics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field, direction) => {
    setSortConfig({ field, direction });
    setSortAnchorEl(null);
    fetchTopics();
  };

  const getSortLabel = () => {
    const labels = {
      created_at: 'Date Created',
      name: 'Topic Name',
      theoretical: 'Theoretical Rating',
      practical: 'Practical Rating',
      problem_solving: 'Problem-Solving Rating',
      recent_practice: 'Recent Practice Rating',
      status: 'Learning Status'
    };
    return `${labels[sortConfig.field]} (${sortConfig.direction === 'asc' ? 'Ascending' : 'Descending'})`;
  };

  const handleSaveTopic = async (topicData) => {
    try {
      const transformedData = {
        user_id: user.id,
        name: topicData.name,
        description: topicData.description,
        field: topicData.field,
        status: topicData.status,
        theoretical: topicData.theoretical,
        practical: topicData.practical,
        problem_solving: topicData.problem_solving,
        recent_practice: topicData.recent_practice,
        resources: topicData.resources || [],
        notes: topicData.notes,
        end_date: topicData.end_date || null,
      };

      const { error } = await supabase
        .from('topics')
        .insert([transformedData]);

      if (error) throw error;
      setIsSidebarOpen(false);
      fetchTopics();
    } catch (error) {
      console.error('Error saving topic:', error);
    }
  };

  const handleUpdateTopic = async (topicId, updatedData) => {
    try {
      const transformedData = {
        name: updatedData.name,
        description: updatedData.description,
        field: updatedData.field,
        status: updatedData.status,
        theoretical: updatedData.theoretical,
        practical: updatedData.practical,
        problem_solving: updatedData.problem_solving,
        recent_practice: updatedData.recent_practice,
        resources: updatedData.resources || [],
        notes: updatedData.notes,
        end_date: updatedData.end_date || null,
      };

      const { error } = await supabase
        .from('topics')
        .update(transformedData)
        .eq('id', topicId)
        .eq('user_id', user.id);

      if (error) throw error;
      fetchTopics();
    } catch (error) {
      console.error('Error updating topic:', error);
    }
  };

  const topicsByField = topics.reduce((acc, topic) => {
    if (!acc[topic.field]) {
      acc[topic.field] = [];
    }
    acc[topic.field].push(topic);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <main className="bg-black min-h-screen p-10 xl:p-40">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-bold text-white mb-2">Topic Knowledge</h1>
          <p className="text-white/60">
            Track your knowledge level across different topics
          </p>
        </div>
        <div className="mt-8 flex justify-center">
          <AnalysisLink
            analysisType="Advanced Topic"
            href="/analytics/#topics"
            tooltipText="View detailed topic analytics, knowledge graphs, and learning patterns"
          />
        </div>
        <div className="flex items-center gap-4">
          <CustomTooltip title="Sort topics" placement="left">
            <IconButton
              onClick={(e) => setSortAnchorEl(e.currentTarget)}
              sx={{
                color: 'white',
                '&:hover': {
                  backgroundColor: '#CEABB1',
                  color: 'white',
                },
              }}
            >
              <IconFilter size={24} />
            </IconButton>
          </CustomTooltip>
          <Menu
            anchorEl={sortAnchorEl}
            open={Boolean(sortAnchorEl)}
            onClose={() => setSortAnchorEl(null)}
            PaperProps={{
              sx: {
                bgcolor: 'black',
                color: 'white',
                border: '1px solid #CEABB1',
                borderRadius: '8px',
                mt: 1,
                '& .MuiMenuItem-root': {
                  color: 'white',
                  fontSize: '0.875rem',
                  py: 1.5,
                  px: 2,
                  '&:hover': {
                    bgcolor: '#CEABB1',
                    color: 'white',
                  },
                  '&:not(:last-child)': {
                    borderBottom: '1px solid rgba(206, 171, 177, 0.1)',
                  },
                },
              },
            }}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          >
            <MenuItem 
              onClick={() => handleSort('created_at', 'desc')}
              sx={{
                bgcolor: sortConfig.field === 'created_at' && sortConfig.direction === 'desc' ? '#CEABB1' : 'transparent',
              }}
            >
              Date Created (Newest)
            </MenuItem>
            <MenuItem 
              onClick={() => handleSort('created_at', 'asc')}
              sx={{
                bgcolor: sortConfig.field === 'created_at' && sortConfig.direction === 'asc' ? '#CEABB1' : 'transparent',
              }}
            >
              Date Created (Oldest)
            </MenuItem>
            <MenuItem 
              onClick={() => handleSort('name', 'asc')}
              sx={{
                bgcolor: sortConfig.field === 'name' && sortConfig.direction === 'asc' ? '#CEABB1' : 'transparent',
              }}
            >
              Topic Name (A-Z)
            </MenuItem>
            <MenuItem 
              onClick={() => handleSort('name', 'desc')}
              sx={{
                bgcolor: sortConfig.field === 'name' && sortConfig.direction === 'desc' ? '#CEABB1' : 'transparent',
              }}
            >
              Topic Name (Z-A)
            </MenuItem>
            <MenuItem 
              onClick={() => handleSort('theoretical', 'asc')}
              sx={{
                bgcolor: sortConfig.field === 'theoretical' && sortConfig.direction === 'asc' ? '#CEABB1' : 'transparent',
              }}
            >
              Theoretical Rating (Lowest)
            </MenuItem>
            <MenuItem 
              onClick={() => handleSort('theoretical', 'desc')}
              sx={{
                bgcolor: sortConfig.field === 'theoretical' && sortConfig.direction === 'desc' ? '#CEABB1' : 'transparent',
              }}
            >
              Theoretical Rating (Highest)
            </MenuItem>
            <MenuItem 
              onClick={() => handleSort('practical', 'asc')}
              sx={{
                bgcolor: sortConfig.field === 'practical' && sortConfig.direction === 'asc' ? '#CEABB1' : 'transparent',
              }}
            >
              Practical Rating (Lowest)
            </MenuItem>
            <MenuItem 
              onClick={() => handleSort('practical', 'desc')}
              sx={{
                bgcolor: sortConfig.field === 'practical' && sortConfig.direction === 'desc' ? '#CEABB1' : 'transparent',
              }}
            >
              Practical Rating (Highest)
            </MenuItem>
            <MenuItem 
              onClick={() => handleSort('problem_solving', 'asc')}
              sx={{
                bgcolor: sortConfig.field === 'problem_solving' && sortConfig.direction === 'asc' ? '#CEABB1' : 'transparent',
              }}
            >
              Problem-Solving Rating (Lowest)
            </MenuItem>
            <MenuItem 
              onClick={() => handleSort('problem_solving', 'desc')}
              sx={{
                bgcolor: sortConfig.field === 'problem_solving' && sortConfig.direction === 'desc' ? '#CEABB1' : 'transparent',
              }}
            >
              Problem-Solving Rating (Highest)
            </MenuItem>
            <MenuItem 
              onClick={() => handleSort('recent_practice', 'asc')}
              sx={{
                bgcolor: sortConfig.field === 'recent_practice' && sortConfig.direction === 'asc' ? '#CEABB1' : 'transparent',
              }}
            >
              Recent Practice Rating (Lowest)
            </MenuItem>
            <MenuItem 
              onClick={() => handleSort('recent_practice', 'desc')}
              sx={{
                bgcolor: sortConfig.field === 'recent_practice' && sortConfig.direction === 'desc' ? '#CEABB1' : 'transparent',
              }}
            >
              Recent Practice Rating (Highest)
            </MenuItem>
            <MenuItem 
              onClick={() => handleSort('status', 'asc')}
              sx={{
                bgcolor: sortConfig.field === 'status' && sortConfig.direction === 'asc' ? '#CEABB1' : 'transparent',
              }}
            >
              Learning Status (A-Z)
            </MenuItem>
            <MenuItem 
              onClick={() => handleSort('status', 'desc')}
              sx={{
                bgcolor: sortConfig.field === 'status' && sortConfig.direction === 'desc' ? '#CEABB1' : 'transparent',
              }}
            >
              Learning Status (Z-A)
            </MenuItem>
          </Menu>
          <CustomTooltip title="Add new topic" placement="left">
            <Button
              variant='text'
              onClick={() => setIsSidebarOpen(true)}
              sx={{
                minWidth: 'auto',
                p: 1,
                borderRadius: '8px',
                backgroundColor: 'transparent',
                '&:hover': {
                  backgroundColor: '#CEABB1',
                  '& .MuiSvgIcon-root': {
                    color: 'white',
                  },
                },
                transition: 'all 0.2s ease-in-out',
              }}
            >
              <IconPlus size={24} className="text-white" />
            </Button>
          </CustomTooltip>
        </div>
      </div>

      {sortConfig.field !== 'created_at' && (
        <div className="mb-4 text-white/60 text-sm">
          Sorted by: {getSortLabel()}
        </div>
      )}

      <TopicOverview topics={topics} />

      <div className="space-y-8">
        {Object.entries(topicsByField).map(([field, fieldTopics]) => (
          <FieldSection
            key={field}
            field={field}
            topics={fieldTopics}
            onUpdate={handleUpdateTopic}
          />
        ))}
      </div>

      <TopicSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onSave={handleSaveTopic}
      />
    </main>
  );
} 