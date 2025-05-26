"use client"
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { 
  IconStar, 
  IconStarFilled, 
  IconPlus, 
  IconBook, 
  IconLink,
  IconNotes,
  IconChevronDown,
  IconChevronUp,
  IconX,
  IconSearch
} from '@tabler/icons-react';
import { Tooltip, Button } from '@mui/material';
import TopicSidebar from '@/components/topics/knowledge/TopicSidebar';
import FieldSection from '@/components/topics/knowledge/FieldSection';

export default function TopicsKnowledgePage() {
  const { user } = useAuth();
  const [topics, setTopics] = useState([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);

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
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTopics(data || []);
    } catch (error) {
      console.error('Error fetching topics:', error);
    } finally {
      setLoading(false);
    }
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
        <div className="flex items-center gap-4">
          <Tooltip title="Add new topic" placement="left">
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
              }}            >
              <IconPlus size={24} className="text-white" />
            </Button>
          </Tooltip>
        </div>
      </div>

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