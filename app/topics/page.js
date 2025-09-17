"use client"
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { useTopics } from '@/lib/hooks/useTopics';
import {
  IconPlus,
  IconFilter,
} from '@tabler/icons-react';
import { Button, IconButton, Menu, MenuItem, Typography } from '@mui/material';
import TopicSidebar from '@/components/topics/TopicSidebar';
import FieldSection from '@/components/topics/FieldSection';
import TopicOverview from '@/components/topics/TopicOverview';
import UnderlineLink from '@/components/UnderlineLink';
import CustomTooltip from '@/components/CustomTooltip';
{/* Disabled imports due to spacedRepitition being disabled currently
import CustomAccordion from '@/components/CustomAccordion';
import { IconInfoCircle } from '@tabler/icons-react';
*/}
import { requestEmbeddingUpdate } from '@/lib/embeddingClient';
import { canAddTopic, getTopicQuota } from '@/lib/utils/quota/topicQuota';
import { TOPIC_LIMITS } from '@/lib/utils/constants';
import UpgradeNotice from '@/components/UpgradeNotice';
import { LoadingIndicator } from '@/components/ui';
import PushNotification from '@/components/PushNotification';
import { useRouter } from 'next/navigation';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export default function TopicsKnowledgePage() {
  const { user } = useAuth();
  const { topics, loading, error, fetchTopics } = useTopics(user);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sortAnchorEl, setSortAnchorEl] = useState(null);
  const [expandedSection, setExpandedSection] = useState('');
  const [limitError, setLimitError] = useState('');
  const [sortConfig, setSortConfig] = useState({
    field: 'created_at',
    direction: 'desc'
  });
  const [topicQuota, setTopicQuota] = useState(null);
  const router = useRouter();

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
      fetchTopics({ sortField: sortConfig.field, sortDirection: sortConfig.direction });
    }
  }, [user, fetchTopics, sortConfig]);

  useEffect(() => {
    const fetchQuota = async () => {
      if (!user) return;
      const q = await getTopicQuota(user.id);
      setTopicQuota(q);
    };
    fetchQuota();
  }, [user, topics]);

  const handleSort = (field, direction) => {
    setSortConfig({ field, direction });
    setSortAnchorEl(null);
    // fetchTopics({ sortField: field, sortDirection: direction });
  };

  const handleSaveTopic = async (topicData) => {
    try {
      // Topic limits simply check the total number of topics a user owns.
      // There is no time window; free users just cannot exceed the limit.
      const allowed = await canAddTopic(user.id);
      if (!allowed) {
        setLimitError(
          <UpgradeNotice
            message={`Free plan allows up to ${TOPIC_LIMITS.free} topics.`}
          />
        );
        return;
      }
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

      const { data, error } = await supabase
        .from('topics')
        .insert([transformedData])
        .select()
        .maybeSingle();

      if (error) throw error;
      const { data: sessionData } = await supabase.auth.getSession();
      // Insert embedding for the new topic so it is searchable
      await requestEmbeddingUpdate(
        'topics',
        data,
        'upsert',
        sessionData?.session?.access_token
      );
      setIsSidebarOpen(false);
      setLimitError('');
      fetchTopics({ sortField: sortConfig.field, sortDirection: sortConfig.direction });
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

      const { data, error } = await supabase
        .from('topics')
        .update(transformedData)
        .eq('id', topicId)
        .eq('user_id', user.id)
        .select()
        .maybeSingle();

      if (error) throw error;
      const { data: sessionData } = await supabase.auth.getSession();
      // Update the embedding when a topic changes
      await requestEmbeddingUpdate(
        'topics',
        data,
        'upsert',
        sessionData?.session?.access_token
      );
      fetchTopics({ sortField: sortConfig.field, sortDirection: sortConfig.direction });
    } catch (error) {
      console.error('Error updating topic:', error);
    }
  };

  const handleDeleteTopic = async (topicId) => {
    try {
      const { error } = await supabase
        .from('topics')
        .delete()
        .eq('id', topicId)
        .eq('user_id', user.id);

      if (error) throw error;

      const { data: sessionData } = await supabase.auth.getSession();
      // Delete the associated embedding for this topic
      await requestEmbeddingUpdate(
        'topics',
        { id: topicId },
        'delete',
        sessionData?.session?.access_token
      );

      fetchTopics({ sortField: sortConfig.field, sortDirection: sortConfig.direction });
    } catch (error) {
      console.error('Error deleting topic:', error);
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
        <LoadingIndicator text="Loading" />
      </div>
    );
  }

  const showQuotaNotice =
    topicQuota &&
    isFinite(topicQuota.limit) &&
    topicQuota.limit > 0 &&
    topicQuota.remaining / topicQuota.limit < 0.5;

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
          <UnderlineLink
            analysisType="Advanced Topic"
            href="/analytics/#topic-analysis"
            tooltipText="View detailed topic analytics, knowledge graphs, and learning patterns"
          />
        </div>
      </div>

      {showQuotaNotice && (
        <PushNotification
          text={`Only ${topicQuota?.remaining} topic ${topicQuota.remaining == 1 ? '' : 's'} left on your plan.`}
          openText={false}
          icon='alert'
          onClick={() => router.push('/pricing')}
          upgradeButton={true}
        />
      )}

      {topics.length === 0 && (
        <div className="text-center mb-6 sm:mb-8">
          <Typography className="text-white text-base sm:text-lg mb-2">
            You haven&apos;t created any topics yet. Click &apos;Add Topic&apos; to get started.
          </Typography>
          <Typography className="text-white/60 text-sm sm:text-base">
            Topics help you track your knowledge and measure your progress.
          </Typography>
        </div>
      )}

      {topics.length !== 0 && (
        <TopicOverview topics={topics} />
      )}

      <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
        <div className="w-full sm:w-1/4">
          <Button
            variant="contained"
            startIcon={<IconPlus size={20} />}
            onClick={() => { setLimitError(''); setIsSidebarOpen(true); }}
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
          <CustomTooltip content="Topics: Sort topics" placement="right">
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
              onDeleteTopic={handleDeleteTopic}
            />
          ))}
        </div>
      </div>

      {/* Spaced reptitiion is currently disabled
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
      */}

      <TopicSidebar
        isOpen={isSidebarOpen}
        onClose={() => { setIsSidebarOpen(false); setLimitError(''); }}
        onSave={handleSaveTopic}
        error={limitError}
      />
    </main>
  );
} 