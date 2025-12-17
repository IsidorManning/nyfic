import { useState, useCallback, useEffect, useRef } from 'react';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useDemoData } from '@/lib/demo/DemoDataContext';

export type TopicRecord = {
  id: string;
  topic_id?: string | null;
  name?: string | null;
  color?: string | null;
  description?: string | null;
  total_study_time?: number;
  [key: string]: unknown;
};

type SortDirection = 'asc' | 'desc';

type FetchTopicsOptions = {
  sortField?: string;
  sortDirection?: SortDirection;
};

type UseTopicsResult = {
  topics: TopicRecord[];
  loading: boolean;
  error: string | null;
  fetchTopics: (options?: FetchTopicsOptions) => Promise<void>;
};

type UseTopicsUser = Pick<User, 'id'> | { id: string } | null | undefined;

const supabase: SupabaseClient<any, any, any> = createBrowserSupabase();

const sortDemoTopics = (
  entries: TopicRecord[],
  { sortField, sortDirection }: FetchTopicsOptions = {},
): TopicRecord[] => {
  if (!entries?.length) return [];
  const next = [...entries];
  if (!sortField) return next;
  const dir = sortDirection === 'asc' ? 1 : -1;
  next.sort((a, b) => {
    const left = (a?.[sortField ?? 'name'] ?? '') as string;
    const right = (b?.[sortField ?? 'name'] ?? '') as string;
    if (left === right) return 0;
    return left > right ? dir : -dir;
  });
  return next;
};

export const useTopics = (user: UseTopicsUser): UseTopicsResult => {
  const demoData = useDemoData();
  const demoTopics = demoData?.topics;
  const isDemo = Boolean(demoTopics && demoTopics.length);
  const [topics, setTopics] = useState<TopicRecord[]>(demoTopics ?? []);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const userId = user?.id ?? null;
  const initialFetchRef = useRef<string | null>(null);

  const fetchTopics = useCallback(
    async ({ sortField, sortDirection }: FetchTopicsOptions = {}) => {
      const sortOptions: FetchTopicsOptions = {};
      if (sortField) sortOptions.sortField = sortField;
      if (sortDirection) sortOptions.sortDirection = sortDirection;
      if (demoTopics) {
        setTopics(sortDemoTopics(demoTopics, sortOptions));
        setLoading(false);
        setError(null);
        return;
      }
      if (!userId) return;
      setLoading(true);
      setError(null);

      try {
        let query = supabase.from('topics').select('*').eq('user_id', userId);
        if (sortField) {
          query = query.order(sortField, { ascending: sortDirection === 'asc' });
        }
        const { data, error: queryError } = await query;
        if (queryError) throw queryError;
        setTopics((data ?? []) as TopicRecord[]);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : typeof err === 'string'
              ? err
              : 'Failed to fetch topics';
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [demoTopics, userId],
  );

  useEffect(() => {
    if (demoTopics) {
      setTopics(demoTopics);
      setLoading(false);
      setError(null);
      return;
    }
    if (!userId) {
      setTopics([]);
      initialFetchRef.current = null;
      return;
    }
    if (initialFetchRef.current === userId) return;
    initialFetchRef.current = userId;
    void fetchTopics();
    return () => {
      if (initialFetchRef.current === userId) {
        initialFetchRef.current = null;
      }
    };
  }, [demoTopics, userId, fetchTopics]);

  return { topics, loading, error, fetchTopics };
};

export default useTopics;
