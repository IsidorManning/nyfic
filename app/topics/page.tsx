"use client";

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import UnderlineLink from '@/components/UnderlineLink';
import Notification from '@/components/Notification';
import TopicSidebar from '@/components/topics/TopicSidebar';
import TopicStatsHeader from '@/components/topics/TopicStatsHeader';
import TopicToolbar from '@/components/topics/TopicToolbar';
import TopicMicroCard from '@/components/topics/TopicMicroCard';
import TopicDetailOverlay from '@/components/topics/TopicDetailOverlay';
import TopicTimeDistribution from '@/components/dashboard/TopicTimeDistribution';
import UpgradeNotice from '@/components/UpgradeNotice';
import { CustomContainer, CustomStack, CustomTypography, CustomGrid, CustomBox, LoadingIndicator } from '@/components/ui';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useAuth } from '@/lib/AuthContext';
import { useTopics, type TopicRecord } from '@/lib/hooks/useTopics';
import { useTopicMetrics } from '@/lib/hooks/topics/useTopicMetrics';
import { requestEmbeddingUpdate } from '@/lib/embeddingClient';
import { canAddTopic, getTopicQuota } from '@/lib/utils/quota/topicQuota';
import { TOPIC_LIMITS } from '@/lib/utils/constants';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

type SortDirection = 'asc' | 'desc';

type SortOption = {
  value:
  | 'created_desc'
  | 'created_asc'
  | 'name_asc'
  | 'name_desc'
  | 'most_studied'
  | 'least_studied'
  | 'recently_active';
  label: string;
};

type FilterOption = {
  value: 'all' | 'active' | 'inactive' | 'goal';
  label: string;
};

const SORT_OPTIONS: SortOption[] = [
  { value: 'created_desc', label: 'Recently created' },
  { value: 'created_asc', label: 'Oldest first' },
  { value: 'name_asc', label: 'Name (A-Z)' },
  { value: 'name_desc', label: 'Name (Z-A)' },
  { value: 'most_studied', label: 'Most studied' },
  { value: 'least_studied', label: 'Least studied' },
  { value: 'recently_active', label: 'Recently active' },
];

const FILTER_OPTIONS: FilterOption[] = [
  { value: 'all', label: 'All topics' },
  { value: 'active', label: 'Active this week' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'goal', label: 'With weekly goal' },
];

const compareStrings = (a?: string | null, b?: string | null) => {
  const left = (a ?? '').toLowerCase();
  const right = (b ?? '').toLowerCase();
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
};

const getTimeValue = (value?: string | null) => {
  if (!value) return 0;
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
};

type TopicFormData = {
  name: string;
  description: string;
  field: string;
  status: string;
  target_end_date?: string;
  notes?: string;
  knowledge_level: number;
  emoji?: string;
  accent_color?: string;
  tags: string[];
  weekly_target_minutes: number | null;
};

export default function TopicsKnowledgePage() {
  const { user } = useAuth();
  const { topics, loading, error, fetchTopics } = useTopics(user);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ field: string; direction: SortDirection }>(
    { field: 'created_at', direction: 'desc' },
  );
  const [limitError, setLimitError] = useState<ReactNode | string>('');
  const [topicQuota, setTopicQuota] = useState<{ plan: string; limit: number; remaining: number; count: number } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortValue, setSortValue] = useState<SortOption['value']>('created_desc');
  const [filterValue, setFilterValue] = useState<FilterOption['value']>('all');
  const [selectedTopic, setSelectedTopic] = useState<TopicRecord | null>(null);
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);
  const [sidebarMode, setSidebarMode] = useState<'create' | 'edit'>('create');
  const [sidebarTopic, setSidebarTopic] = useState<TopicRecord | null>(null);
  const [pendingDelete, setPendingDelete] = useState<TopicRecord | null>(null);
  const router = useRouter();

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

  const topicIds = useMemo(
    () => topics.map((topic) => topic.id).filter((id): id is string => Boolean(id)),
    [topics],
  );
  const { metrics, loading: metricsLoading, error: metricsError } = useTopicMetrics(user?.id ?? null, topicIds);

  useEffect(() => {
    if (!selectedTopic) return;
    const updated = topics.find((topic) => topic.id === selectedTopic.id);
    if (!updated) {
      setSelectedTopic(null);
      setIsOverlayOpen(false);
    } else if (updated !== selectedTopic) {
      setSelectedTopic(updated);
    }
  }, [topics, selectedTopic]);

  const handleSortChange = (value: SortOption['value']) => {
    setSortValue(value);
    if (value === 'created_desc') setSortConfig({ field: 'created_at', direction: 'desc' });
    if (value === 'created_asc') setSortConfig({ field: 'created_at', direction: 'asc' });
    if (value === 'name_asc') setSortConfig({ field: 'name', direction: 'asc' });
    if (value === 'name_desc') setSortConfig({ field: 'name', direction: 'desc' });
  };

  const filteredTopics = useMemo(() => {
    const normalizedQuery = searchTerm.trim().toLowerCase();

    let workingList = topics.filter((topic) => {
      if (!normalizedQuery) return true;
      const name = (topic.name ?? '').toString().toLowerCase();
      const description = (topic.description ?? '').toString().toLowerCase();
      const field = (topic.field ?? '').toString().toLowerCase();
      return name.includes(normalizedQuery) || description.includes(normalizedQuery) || field.includes(normalizedQuery);
    });

    workingList = workingList.filter((topic) => {
      const metric = metrics?.[topic.id];
      switch (filterValue) {
        case 'active':
          return (metric?.weekSeconds ?? 0) > 0;
        case 'inactive':
          return (metric?.sessionCount ?? 0) === 0;
        case 'goal':
          return metric?.goalProgress !== null && metric?.goalProgress !== undefined;
        default:
          return true;
      }
    });

    const sorted = [...workingList];
    sorted.sort((a, b) => {
      switch (sortValue) {
        case 'name_asc':
          return compareStrings(a.name as string, b.name as string);
        case 'name_desc':
          return compareStrings(b.name as string, a.name as string);
        case 'most_studied':
          return (metrics[b.id]?.totalSeconds ?? 0) - (metrics[a.id]?.totalSeconds ?? 0);
        case 'least_studied':
          return (metrics[a.id]?.totalSeconds ?? 0) - (metrics[b.id]?.totalSeconds ?? 0);
        case 'recently_active': {
          const left = getTimeValue(metrics[b.id]?.lastSessionAt ?? null);
          const right = getTimeValue(metrics[a.id]?.lastSessionAt ?? null);
          return left - right;
        }
        case 'created_asc':
          return getTimeValue(a.created_at as string) - getTimeValue(b.created_at as string);
        case 'created_desc':
        default:
          return getTimeValue(b.created_at as string) - getTimeValue(a.created_at as string);
      }
    });

    return sorted;
  }, [topics, metrics, searchTerm, filterValue, sortValue]);

  const buildKnowledgeFields = (level: number) => {
    const value = Math.max(1, Math.min(level, 10));
    return {
      theoretical: value,
      practical: value,
      problem_solving: value,
      recent_practice: value,
      average_knowledge: value.toFixed(2),
      knowledge_level: value,
    };
  };

  const handleSaveTopic = async (topicData: TopicFormData) => {
    if (!user) return;
    try {
      const allowed = await canAddTopic(user.id);
      if (!allowed) {
        setLimitError(
          <UpgradeNotice message={`Free plan allows up to ${TOPIC_LIMITS.free} topics.`} />,
        );
        return;
      }

      const knowledge = buildKnowledgeFields(topicData.knowledge_level);
      const transformedData = {
        user_id: user.id,
        name: topicData.name,
        description: topicData.description,
        field: topicData.field,
        status: topicData.status,
        ...knowledge,
        resources: [],
        notes: topicData.notes,
        end_date: topicData.target_end_date || null,
        emoji: topicData.emoji || null,
        accent_color: topicData.accent_color || null,
        tags: topicData.tags ?? [],
        weekly_target_minutes: topicData.weekly_target_minutes ?? null,
      };

      const { data, error: insertError } = await supabase
        .from('topics')
        .insert([transformedData])
        .select()
        .maybeSingle();

      if (insertError) throw insertError;
      const { data: sessionData } = await supabase.auth.getSession();
      await requestEmbeddingUpdate('topics', data, 'upsert', sessionData?.session?.access_token ?? undefined);
      setIsSidebarOpen(false);
      setSidebarTopic(null);
      setLimitError('');
      fetchTopics({ sortField: sortConfig.field, sortDirection: sortConfig.direction });
    } catch (err) {
      console.error('Error saving topic:', err);
    }
  };

  const handleUpdateTopic = async (topicId: string, updatedData: TopicFormData) => {
    if (!user) return;
    try {
      const knowledge = buildKnowledgeFields(updatedData.knowledge_level);
      const transformedData = {
        name: updatedData.name,
        description: updatedData.description,
        field: updatedData.field,
        status: updatedData.status,
        ...knowledge,
        resources: sidebarTopic?.resources ?? [],
        notes: updatedData.notes,
        end_date: updatedData.target_end_date || null,
        emoji: updatedData.emoji || null,
        accent_color: updatedData.accent_color || null,
        tags: updatedData.tags ?? [],
        weekly_target_minutes: updatedData.weekly_target_minutes ?? null,
      };

      const { data, error: updateError } = await supabase
        .from('topics')
        .update(transformedData)
        .eq('id', topicId)
        .eq('user_id', user.id)
        .select()
        .maybeSingle();

      if (updateError) throw updateError;
      const { data: sessionData } = await supabase.auth.getSession();
      await requestEmbeddingUpdate('topics', data, 'upsert', sessionData?.session?.access_token ?? undefined);
      setIsSidebarOpen(false);
      setSidebarTopic(null);
      fetchTopics({ sortField: sortConfig.field, sortDirection: sortConfig.direction });
    } catch (err) {
      console.error('Error updating topic:', err);
    }
  };

  const handleDeleteTopic = async (topicId: string) => {
    if (!user) return;
    try {
      const { error: deleteError } = await supabase
        .from('topics')
        .delete()
        .eq('id', topicId)
        .eq('user_id', user.id);

      if (deleteError) throw deleteError;

      const { data: sessionData } = await supabase.auth.getSession();
      await requestEmbeddingUpdate(
        'topics',
        { id: topicId },
        'delete',
        sessionData?.session?.access_token ?? undefined,
      );

      fetchTopics({ sortField: sortConfig.field, sortDirection: sortConfig.direction });
    } catch (err) {
      console.error('Error deleting topic:', err);
    }
  };

  const handleSelectTopic = (topic: TopicRecord) => {
    setSelectedTopic(topic);
    setIsOverlayOpen(true);
  };

  const openCreateSidebar = () => {
    setSidebarMode('create');
    setSidebarTopic(null);
    setLimitError('');
    setIsSidebarOpen(true);
  };

  const openEditSidebar = (topic: TopicRecord) => {
    setSidebarMode('edit');
    setSidebarTopic(topic);
    setLimitError('');
    setIsSidebarOpen(true);
    setIsOverlayOpen(false);
  };

  const handleStartSession = (topic: TopicRecord) => {
    const topicId = (topic.topic_id as string) ?? topic.id;
    const params = new URLSearchParams();
    if (topicId) params.set('topicId', String(topicId));
    if (topic.name) params.set('topicName', String(topic.name));
    const qs = params.toString();
    router.push(`/sessions${qs ? `?${qs}` : ''}`);
    setIsOverlayOpen(false);
  };

  const performTopicDelete = async (topic?: TopicRecord | null) => {
    if (!topic?.id) return;
    await handleDeleteTopic(topic.id);
    if (sidebarTopic?.id === topic.id) {
      setIsSidebarOpen(false);
      setSidebarTopic(null);
    }
    if (selectedTopic?.id === topic.id) {
      setIsOverlayOpen(false);
      setSelectedTopic(null);
    }
  };

  const requestTopicDelete = (topic: TopicRecord) => {
    setPendingDelete(topic);
  };

  const handleEditTopic = (topic: TopicRecord) => {
    openEditSidebar(topic);
  };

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
    <main className="bg-black min-h-screen py-8">
      <CustomContainer maxWidth="xl">
        <CustomStack spacing={3}>
          <CustomStack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
          >
            <div>
              <CustomTypography variant="h4" sx={{ fontWeight: 600, color: 'white' }}>
                Topic Knowledge
              </CustomTypography>
              <CustomTypography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
                Track your knowledge level and study momentum per topic.
              </CustomTypography>
            </div>
            <UnderlineLink
              href="/analytics/#topic-analysis"
              tooltipText="View detailed topic analytics, knowledge graphs, and learning patterns"
            >
              Topic analytics
            </UnderlineLink>
          </CustomStack>

          {error ? (
            <Notification text={error} icon="alert" />
          ) : null}

          {showQuotaNotice && (
            <Notification
              text={`Only ${topicQuota?.remaining} topic${topicQuota?.remaining === 1 ? '' : 's'} left on your plan.`}
              icon="alert"
              openText="Upgrade"
              onClick={() => router.push('/pricing')}
              upgradeButton
            />
          )}

          <CustomStack spacing={{ xs: 3, md: 5 }}>
            <CustomGrid
              container
              direction="row"
              spacing={{ xs: 2, md: 3 }}
              alignItems="stretch"
              sx={{ flexWrap: { xs: 'wrap', md: 'nowrap' } }}
            >
              <CustomGrid
                item
                xs={12}
                md={8}
                sx={{
                  flexBasis: { md: '70%' },
                  maxWidth: { md: '70%' },
                  minWidth: 0,
                }}
              >
                <TopicTimeDistribution />
              </CustomGrid>
              <CustomGrid
                item
                xs={12}
                md={4}
                sx={{
                  flexBasis: { md: '30%' },
                  maxWidth: { md: '30%' },
                  minWidth: 0,
                }}
              >
                <TopicStatsHeader topics={topics} metrics={metrics} metricsLoading={metricsLoading} />
              </CustomGrid>
            </CustomGrid>

            <TopicToolbar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              sortValue={sortValue}
              onSortChange={handleSortChange}
              filterValue={filterValue}
              onFilterChange={(value) => setFilterValue(value as FilterOption['value'])}
              sortOptions={SORT_OPTIONS}
              filterOptions={FILTER_OPTIONS}
              onAddTopic={openCreateSidebar}
            />
          </CustomStack>

          {metricsError ? (
            <Notification text={metricsError} icon="alert" />
          ) : null}

          {filteredTopics.length === 0 ? (
            <CustomBox bordered sx={{ p: 4, textAlign: 'center' }}>
              <CustomTypography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                {topics.length === 0
                  ? 'You have not created any topics yet.'
                  : 'No topics match your filters.'}
              </CustomTypography>
              <CustomTypography variant="body2" sx={{ color: 'text.secondary' }}>
                {topics.length === 0
                  ? 'Use “Add Topic” to start tracking your learning focus areas.'
                  : 'Try adjusting your search or filter selections to see more topics.'}
              </CustomTypography>
            </CustomBox>
          ) : (
            <CustomGrid container spacing={{ xs: 2, md: 3 }}>
              {filteredTopics.map((topic) => (
                <CustomGrid item xs={12} sm={6} md={4} key={topic.id}>
                  <TopicMicroCard
                    topic={topic}
                    metrics={metrics?.[topic.id]}
                    onSelect={handleSelectTopic}
                    onStartSession={handleStartSession}
                    onEdit={handleEditTopic}
                    onDelete={requestTopicDelete}
                  />
                </CustomGrid>
              ))}
            </CustomGrid>
          )}
        </CustomStack>
      </CustomContainer>

      <TopicSidebar
        isOpen={isSidebarOpen}
        onClose={() => {
          setIsSidebarOpen(false);
          setLimitError('');
          if (sidebarMode === 'create') {
            setSidebarTopic(null);
          }
        }}
        mode={sidebarMode}
        initialValues={sidebarTopic}
        onSubmit={(data: TopicFormData) => {
          if (sidebarMode === 'edit' && sidebarTopic?.id) {
            return handleUpdateTopic(sidebarTopic.id, data);
          }
          return handleSaveTopic(data);
        }}
        onDelete={sidebarMode === 'edit' && sidebarTopic ? () => requestTopicDelete(sidebarTopic) : undefined}
        error={limitError}
      />

      <TopicDetailOverlay
        open={isOverlayOpen}
        topic={selectedTopic}
        metrics={selectedTopic ? metrics?.[selectedTopic.id] : undefined}
        onClose={() => setIsOverlayOpen(false)}
        onStartSession={handleStartSession}
        onEdit={handleEditTopic}
        onDelete={requestTopicDelete}
      />

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={async () => {
          await performTopicDelete(pendingDelete);
          setPendingDelete(null);
        }}
        title="Delete topic"
        message={`Delete ${pendingDelete?.name ?? 'this topic'}? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
      />
    </main>
  );
}
