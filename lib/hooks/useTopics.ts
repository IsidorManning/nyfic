import { useState, useCallback, useEffect, useRef } from 'react';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createBrowserSupabase } from '@/lib/supabase/browser';

export type TopicRecord = {
  id: string;
  topic_id?: string | null;
  name?: string | null;
  color?: string | null;
  description?: string | null;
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

export const useTopics = (user: UseTopicsUser): UseTopicsResult => {
  const [topics, setTopics] = useState<TopicRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const userId = user?.id ?? null;
  const initialFetchRef = useRef<string | null>(null);

  const fetchTopics = useCallback(
    async ({ sortField, sortDirection }: FetchTopicsOptions = {}) => {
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
    [userId],
  );

  useEffect(() => {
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
  }, [userId, fetchTopics]);

  return { topics, loading, error, fetchTopics };
};

export default useTopics;
