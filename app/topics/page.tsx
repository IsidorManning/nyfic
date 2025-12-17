"use client";

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Notification from '@/components/Notification';
import TopicStatsHeader from '@/components/topics/TopicStatsHeader';
import TopicToolbar from '@/components/topics/TopicToolbar';
import TopicMicroCard from '@/components/topics/TopicMicroCard';
import UpgradeNotice from '@/components/UpgradeNotice';
import {
  CustomContainer,
  CustomStack,
  CustomTypography,
  CustomGrid,
  CustomBox,
  CustomSkeleton,
  LoadingIndicator,
} from '@/components/ui';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useAuth } from '@/lib/AuthContext';
import { useTopics, type TopicRecord } from '@/lib/hooks/useTopics';
import { useTopicMetrics } from '@/lib/hooks/topics/useTopicMetrics';
import { requestEmbeddingUpdate } from '@/lib/embeddingClient';
import { canAddTopic, getTopicQuota } from '@/lib/utils/quota/topicQuota';
import { TOPIC_LIMITS } from '@/lib/utils/constants';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useDemoData } from '@/lib/demo/DemoDataContext';
import type { TopicTimeDistributionProps } from '@/components/dashboard/TopicTimeDistribution';

const ChartSkeleton = () => (
  <CustomBox bordered sx={{ p: { xs: 3, md: 4 } }}>
    <div className="h-[200px] sm:h-[250px] md:h-[300px] animate-pulse rounded-2xl bg-white/5" />
  </CustomBox>
);

const TopicCardSkeleton = () => (
  <CustomBox bordered sx={{ p: 2, height: '100%' }}>
    <CustomStack spacing={1.5}>
      <CustomSkeleton width="50%" height={18} />
      <CustomSkeleton width="70%" height={14} />
      <CustomSkeleton width="40%" height={12} />
      <CustomSkeleton width="60%" height={28} sx={{ borderRadius: 1.5 }} />
    </CustomStack>
  </CustomBox>
);

const TopicSidebar = dynamic(() => import('@/components/topics/TopicSidebar'), {
  ssr: false,
  loading: () => null,
});

const TopicDetailOverlay = dynamic(() => import('@/components/topics/TopicDetailOverlay'), {
  ssr: false,
  loading: () => null,
});

const TopicTimeDistribution = dynamic(
  () => import('@/components/dashboard/TopicTimeDistribution'),
  {
    ssr: false,
    loading: ChartSkeleton,
  },
) as ComponentType<TopicTimeDistributionProps>;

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

const TOPIC_SKELETON_COUNT = 6;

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
  const demoData = useDemoData();
  const allowTopicCreation = demoData?.features?.topics?.allowCreation !== false;
  const topicStudySeries = demoData?.topicStudySeries;
  const topicStudyDefaultRange = (demoData?.topicStudyDefaultRange ?? 'month') as 'week' | 'month' | 'year';
  const topicStudyFallbackSeries = topicStudySeries?.__all?.[topicStudyDefaultRange];
  const { topics, loading, error, fetchTopics } = useTopics(user);
  const topicDistributionDemoProps = useMemo<Partial<TopicTimeDistributionProps> | null>(() => {
    if (!topicStudySeries) return null;
    const base: Partial<TopicTimeDistributionProps> = {
      demoTopics: topics,
      demoSeriesByTopicAndRange: topicStudySeries,
      defaultRange: topicStudyDefaultRange,
    };
    if (topicStudyFallbackSeries) {
      base.demoData = topicStudyFallbackSeries;
    }
    return base;
  }, [topicStudyDefaultRange, topicStudyFallbackSeries, topicStudySeries, topics]);
  const userId = user?.id ?? null;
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
  const [shouldRenderCharts, setShouldRenderCharts] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const fetchQuota = async () => {
      if (!userId) {
        setTopicQuota(null);
        return;
      }
      const q = await getTopicQuota(userId);
      setTopicQuota(q);
    };
    fetchQuota();
  }, [userId, topics.length]);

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

  useEffect(() => {
    if (selectedTopic || topics.length === 0) return;
    setSelectedTopic(topics[0] ?? null);
  }, [topics, selectedTopic]);

  useEffect(() => {
    if (shouldRenderCharts) return;
    let idleHandle: number | null = null;
    let timeoutHandle: ReturnType<typeof setTimeout> | number | null = null;

    const enableCharts = () => {
      setShouldRenderCharts(true);
    };

    if (typeof window !== 'undefined') {
      const win = window as typeof window & {
        requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
        cancelIdleCallback?: (handle: number) => void;
      };
      if (win.requestIdleCallback) {
        idleHandle = win.requestIdleCallback(enableCharts, { timeout: 1200 });
      } else {
        timeoutHandle = window.setTimeout(enableCharts, 400);
      }
    }

    return () => {
      if (idleHandle !== null && typeof window !== 'undefined') {
        const win = window as typeof window & { cancelIdleCallback?: (handle: number) => void };
        win.cancelIdleCallback?.(idleHandle);
      }
      if (timeoutHandle !== null) {
        clearTimeout(timeoutHandle);
      }
    };
  }, [shouldRenderCharts]);

  const handleSortChange = useCallback((value: string) => {
    const typedValue = value as SortOption['value'];
    setSortValue(typedValue);
    if (typedValue === 'created_desc') setSortConfig({ field: 'created_at', direction: 'desc' });
    if (typedValue === 'created_asc') setSortConfig({ field: 'created_at', direction: 'asc' });
    if (typedValue === 'name_asc') setSortConfig({ field: 'name', direction: 'asc' });
    if (typedValue === 'name_desc') setSortConfig({ field: 'name', direction: 'desc' });
  }, []);
  const handleFilterChange = useCallback((value: FilterOption['value']) => {
    setFilterValue(value);
  }, []);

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
    const knowledgeLevel = Math.max(1, Math.min(level, 10));
    return { knowledge_level: knowledgeLevel };
  };

  const handleSaveTopic = useCallback(async (topicData: TopicFormData) => {
    if (!userId) return;
    try {
      const allowed = await canAddTopic(userId);
      if (!allowed) {
        setLimitError(
          <UpgradeNotice message={`Free plan allows up to ${TOPIC_LIMITS.free} topics.`} />,
        );
        return;
      }

      const knowledge = buildKnowledgeFields(topicData.knowledge_level);
      const transformedData = {
        user_id: userId,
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
      const accessToken = sessionData?.session?.access_token;
      if (accessToken && data) {
        await requestEmbeddingUpdate('topics', data, 'upsert', accessToken);
      }
      setIsSidebarOpen(false);
      setSidebarTopic(null);
      setLimitError('');
      fetchTopics({ sortField: sortConfig.field, sortDirection: sortConfig.direction });
    } catch (err) {
      console.error('Error saving topic:', err);
    }
  }, [userId, fetchTopics, sortConfig.field, sortConfig.direction]);

  const handleUpdateTopic = useCallback(async (topicId: string, updatedData: TopicFormData) => {
    if (!userId) return;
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
        .eq('user_id', userId)
        .select()
        .maybeSingle();

      if (updateError) throw updateError;
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      if (accessToken && data) {
        await requestEmbeddingUpdate('topics', data, 'upsert', accessToken);
      }
      setIsSidebarOpen(false);
      setSidebarTopic(null);
      fetchTopics({ sortField: sortConfig.field, sortDirection: sortConfig.direction });
    } catch (err) {
      console.error('Error updating topic:', err);
    }
  }, [userId, sidebarTopic?.resources, fetchTopics, sortConfig.field, sortConfig.direction]);

  const handleDeleteTopic = useCallback(async (topicId: string) => {
    if (!userId) return;
    try {
      const { error: deleteError } = await supabase
        .from('topics')
        .delete()
        .eq('id', topicId)
        .eq('user_id', userId);

      if (deleteError) throw deleteError;

      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;
      if (accessToken) {
        await requestEmbeddingUpdate(
          'topics',
          { id: topicId },
          'delete',
          accessToken,
        );
      }

      fetchTopics({ sortField: sortConfig.field, sortDirection: sortConfig.direction });
    } catch (err) {
      console.error('Error deleting topic:', err);
    }
  }, [userId, fetchTopics, sortConfig.field, sortConfig.direction]);

  const handleSelectTopic = useCallback((topic: TopicRecord) => {
    setSelectedTopic(topic);
    setIsOverlayOpen(true);
  }, []);

  const openCreateSidebar = useCallback(() => {
    setSidebarMode('create');
    setSidebarTopic(null);
    setLimitError('');
    setIsSidebarOpen(true);
  }, []);

  const openEditSidebar = useCallback((topic: TopicRecord) => {
    setSidebarMode('edit');
    setSidebarTopic(topic);
    setLimitError('');
    setIsSidebarOpen(true);
    setIsOverlayOpen(false);
  }, []);

  const handleStartSession = useCallback((topic: TopicRecord) => {
    const topicId = (topic.topic_id as string) ?? topic.id;
    const params = new URLSearchParams();
    if (topicId) params.set('topicId', String(topicId));
    if (topic.name) params.set('topicName', String(topic.name));
    const qs = params.toString();
    router.push(`/sessions${qs ? `?${qs}` : ''}`);
    setIsOverlayOpen(false);
  }, [router]);

  const performTopicDelete = useCallback(async (topic?: TopicRecord | null) => {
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
  }, [handleDeleteTopic, sidebarTopic?.id, selectedTopic?.id]);

  const requestTopicDelete = useCallback((topic: TopicRecord) => {
    setPendingDelete(topic);
  }, []);

  const handleEditTopic = useCallback((topic: TopicRecord) => {
    openEditSidebar(topic);
  }, [openEditSidebar]);

  const handleSidebarSubmit = useCallback((data: TopicFormData) => {
    if (sidebarMode === 'edit' && sidebarTopic?.id) {
      return handleUpdateTopic(sidebarTopic.id, data);
    }
    return handleSaveTopic(data);
  }, [handleSaveTopic, handleUpdateTopic, sidebarMode, sidebarTopic?.id]);

  const handleSidebarClose = useCallback(() => {
    setIsSidebarOpen(false);
    setLimitError('');
    if (sidebarMode === 'create') {
      setSidebarTopic(null);
    }
  }, [sidebarMode]);

  const handleOverlayClose = useCallback(() => {
    setIsOverlayOpen(false);
  }, []);

  const sidebarDeleteHandler = useMemo(() => {
    if (sidebarMode === 'edit' && sidebarTopic) {
      return () => requestTopicDelete(sidebarTopic);
    }
    return undefined;
  }, [sidebarMode, sidebarTopic, requestTopicDelete]);

  const toolbarFilterChange = useCallback(
    (value: string) => {
      handleFilterChange(value as FilterOption['value']);
    },
    [handleFilterChange],
  );

  const showQuotaNotice =
    topicQuota &&
    isFinite(topicQuota.limit) &&
    topicQuota.limit > 0 &&
    topicQuota.remaining / topicQuota.limit < 0.5;

  const isInitialLoading = loading && topics.length === 0;
  const shouldShowEmptyState = !loading && filteredTopics.length === 0;

  return (
    <>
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
                  {shouldRenderCharts ? (
                    <TopicTimeDistribution
                      topics={topics}
                      {...(topicDistributionDemoProps ?? {})}
                    />
                  ) : (
                    <ChartSkeleton />
                  )}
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
                onFilterChange={toolbarFilterChange}
                sortOptions={SORT_OPTIONS}
                filterOptions={FILTER_OPTIONS}
                onAddTopic={openCreateSidebar}
                allowAddButton={allowTopicCreation}
              />
            </CustomStack>

            {metricsError ? (
              <Notification text={metricsError} icon="alert" />
            ) : null}

            {isInitialLoading ? (
              <CustomGrid container spacing={{ xs: 2, md: 3 }}>
                {Array.from({ length: TOPIC_SKELETON_COUNT }).map((_, index) => (
                  <CustomGrid item xs={12} sm={6} md={4} key={`topic-skeleton-${index}`}>
                    <TopicCardSkeleton />
                  </CustomGrid>
                ))}
              </CustomGrid>
            ) : shouldShowEmptyState ? (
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
          onClose={handleSidebarClose}
          mode={sidebarMode}
          initialValues={sidebarTopic}
          onSubmit={handleSidebarSubmit}
          onDelete={sidebarDeleteHandler}
          error={limitError}
        />

        <TopicDetailOverlay
          open={isOverlayOpen}
          topic={selectedTopic}
          metrics={selectedTopic ? metrics?.[selectedTopic.id] : undefined}
          onClose={handleOverlayClose}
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

      <LoadingIndicator open={isInitialLoading} message="Loading topics..." />
    </>
  );
}
