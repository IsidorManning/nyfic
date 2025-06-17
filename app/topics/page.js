"use client"
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { 
  IconPlus, 
  IconFilter,
} from '@tabler/icons-react';
import { Button, IconButton, Menu, MenuItem } from '@mui/material';
import TopicSidebar from '@/components/topics/knowledge/TopicSidebar';
import FieldSection from '@/components/topics/knowledge/FieldSection';
import TopicOverview from '@/components/topics/knowledge/TopicOverview';
import AnalysisLink from '@/components/AnalysisLink';
import CustomTooltip from '@/components/CustomTooltip';
import { applySpacedRepetitionDecay } from '@/lib/utils/spacedRepetitionUtils';
import CustomAccordion from '@/components/CustomAccordion';
import { IconInfoCircle } from '@tabler/icons-react';

export default function TopicsKnowledgePage() {
  const { user } = useAuth();
  const [topics, setTopics] = useState([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sortAnchorEl, setSortAnchorEl] = useState(null);
  const [expandedSection, setExpandedSection] = useState('');
  const [sortConfig, setSortConfig] = useState({
    field: 'created_at',
    direction: 'desc'
  });

  const menuProps = {
    PaperProps: {
      sx: {
        bgcolor: 'black',
        color: 'white',
        '& .MuiMenuItem-root': {
          color: 'white',
          '&:hover': { bgcolor: 'rgba(206, 171, 177, 0.1)' },
          '&.Mui-selected': { bgcolor: 'rgba(206, 171, 177, 0.2)' }
        }
      }
    }
  };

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
      const processed = applySpacedRepetitionDecay(data || []);
      setTopics(processed);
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
        average_knowledge: ((topicData.theoretical + topicData.practical + topicData.problem_solving + topicData.recent_practice) / 4).toFixed(2)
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
        average_knowledge: ((updatedData.theoretical + updatedData.practical + updatedData.problem_solving + updatedData.recent_practice) / 4).toFixed(2)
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
    <main className="bg-black min-h-screen p-4 sm:p-6 md:p-8 lg:p-10 xl:p-20">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">Topic Knowledge</h1>
          <p className="text-white/60 text-sm sm:text-base">
            Track your knowledge level across different topics
          </p>
        </div>
        <div className="flex items-center gap-4">
          <AnalysisLink
            analysisType="Advanced Topic"
            href="/analytics/#topic-analysis"
            tooltipText="View detailed topic analytics, knowledge graphs, and learning patterns"
          />
        </div>
      </div>

      <TopicOverview topics={topics} />

      <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
        <div className="w-full sm:w-1/4">
          <Button
            variant="contained"
            startIcon={<IconPlus size={20} />}
            onClick={() => setIsSidebarOpen(true)}
            sx={{
              backgroundColor: '#CEABB1',
              color: 'white',
              '&:hover': {
                backgroundColor: '#b88d93',
              },
              width: '100%',
              py: 1.5,
            }}
          >
            Add Topic
          </Button>
          <CustomTooltip title="Sort topics" placement="right">
            <IconButton
              onClick={(e) => setSortAnchorEl(e.currentTarget)}
              sx={{
                color: 'white',
                '&:hover': {
                  backgroundColor: '#CEABB1',
                  color: 'white',
                },
                marginTop: "4px",
              }}
            >
              <IconFilter size={24} />
            </IconButton>
          </CustomTooltip>
          <Menu
            anchorEl={sortAnchorEl}
            open={Boolean(sortAnchorEl)}
            onClose={() => setSortAnchorEl(null)}
            PaperProps={menuProps.PaperProps}
          >
            <MenuItem onClick={() => handleSort('created_at', 'desc')} selected={sortConfig.field === 'created_at' && sortConfig.direction === 'desc'}>
              Date Created (Newest)
            </MenuItem>
            <MenuItem onClick={() => handleSort('created_at', 'asc')} selected={sortConfig.field === 'created_at' && sortConfig.direction === 'asc'}>
              Date Created (Oldest)
            </MenuItem>
            <MenuItem onClick={() => handleSort('name', 'asc')} selected={sortConfig.field === 'name' && sortConfig.direction === 'asc'}>
              Topic Name (A-Z)
            </MenuItem>
            <MenuItem onClick={() => handleSort('name', 'desc')} selected={sortConfig.field === 'name' && sortConfig.direction === 'desc'}>
              Topic Name (Z-A)
            </MenuItem>
          </Menu>
        </div>
        <div className="w-full sm:w-3/4">

          {Object.entries(topicsByField).map(([field, fieldTopics]) => (
            <FieldSection
              key={field}
              field={field}
              topics={fieldTopics}
              onUpdateTopic={handleUpdateTopic}
            />
          ))}
        </div>
      </div>

      <div className="mt-6">
        <CustomAccordion
          id="knowledge-decay"
          title="How Does Knowledge Decay Work?"
          subtitle="Why your scores change over time"
          icon={IconInfoCircle}
          expandedSection={expandedSection}
          setExpandedSection={setExpandedSection}
        >
          <div className="prose prose-invert max-w-none text-white text-sm">
            <p>
              Each topic stores the date you last reviewed it and the interval for
              the next review. If you go past that interval, your knowledge scores
              slowly drop by <code>0.1</code> for every day overdue (up to four
              points). Reviewing a topic resets the timer and extends the interval
              based on its ease factor.
            </p>
            <p>
              This decay encourages regular reviews so that the knowledge level you
              see reflects how fresh the material is in your memory.
            </p>
          </div>
        </CustomAccordion>
      </div>

      <TopicSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onSave={handleSaveTopic}
      />
    </main>
  );
} 