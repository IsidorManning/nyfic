import { useState, useCallback, useEffect } from 'react';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

// import { applySpacedRepetitionDecay } from '../utils/spacedRepetitionUtils';

export const useTopics = (user) => {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchTopics = useCallback(
    async ({ sortField, sortDirection } = {}) => {
      if (!user) return;
      setLoading(true);
      setError(null);
      try {
        let query = supabase.from('topics').select('*').eq('user_id', user.id);
        if (sortField) {
          query = query.order(sortField, { ascending: sortDirection === 'asc' });
        }
        const { data, error } = await query;
        if (error) throw error;
        // const processed = applySpacedRepetitionDecay(data || []);
        setTopics(data || []);
      } catch (err) {
        setError(err.message || 'Failed to fetch topics');
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  useEffect(() => {
    if (user) {
      fetchTopics();
    } else {
      setTopics([]);
    }
  }, [user, fetchTopics]);

  return { topics, loading, error, fetchTopics };
};

export default useTopics;