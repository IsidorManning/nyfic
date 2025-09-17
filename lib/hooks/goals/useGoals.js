import { useState, useEffect, useCallback } from 'react';
import { requestEmbeddingUpdate } from '@/lib/embeddingClient';
import { evaluateStudyGoals } from '@/lib/utils/goalUtils';
import { evaluateStudyChallenges } from '@/lib/utils/challengeUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export const useGoals = (user) => {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchGoals = useCallback(async () => {
    if (!user) {
      setGoals([]);
      setLoading(false);
      return;
    }

    try {
      setError(null);

      const { data, error } = await supabase
        .from('study_goals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
        });
        setError(error.message || 'Failed to fetch goals');
        throw error;
      }

      await evaluateStudyGoals(user.id);
      await evaluateStudyChallenges(user.id);

      setGoals(data || []);
    } catch (err) {
      console.error('Error fetching goals:', {
        message: err.message,
        details: err.details,
        hint: err.hint,
        code: err.code,
      });
      setError(err.message || 'Failed to fetch goals');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const saveGoal = useCallback(
    async (goalData, editingGoal) => {
      if (!user) {
        setError('You must be logged in to save goals');
        return;
      }

      try {
        setError(null);

        if (editingGoal) {
          const { data, error } = await supabase
            .from('study_goals')
            .update(goalData)
            .eq('id', editingGoal.id)
            .select()
            .maybeSingle();

          if (error) {
            console.error('Supabase update error:', {
              message: error.message,
              details: error.details,
              hint: error.hint,
              code: error.code,
            });
            setError(error.message || 'Failed to update goal');
            throw error;
          }
          const { data: sessionData } = await supabase.auth.getSession();
          await requestEmbeddingUpdate(
            'study_goals',
            data,
            'upsert',
            sessionData?.session?.access_token
          );
        } else {
          const { data, error } = await supabase
            .from('study_goals')
            .insert([{ ...goalData, user_id: user.id }])
            .select()
            .maybeSingle();

          if (error) {
            console.error('Supabase insert error:', {
              message: error.message,
              details: error.details,
              hint: error.hint,
              code: error.code,
            });
            setError(error.message || 'Failed to create goal');
            throw error;
          }
          const { data: sessionData } = await supabase.auth.getSession();
          await requestEmbeddingUpdate(
            'study_goals',
            data,
            'upsert',
            sessionData?.session?.access_token
          );
        }

        await fetchGoals();
      } catch (err) {
        console.error('Error saving goal:', {
          message: err.message,
          details: err.details,
          hint: err.hint,
          code: err.code,
        });
        setError(err.message || 'Failed to save goal');
      }
    },
    [user, fetchGoals]
  );

  const deleteGoal = useCallback(
    async (goalId) => {
      if (!user) {
        setError('You must be logged in to delete goals');
        return;
      }

      try {
        setError(null);

        const { error } = await supabase
          .from('study_goals')
          .delete()
          .eq('id', goalId);

        if (error) {
          console.error('Supabase delete error:', {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code,
          });
          setError(error.message || 'Failed to delete goal');
          throw error;
        }

        const { data: sessionData } = await supabase.auth.getSession();
        await requestEmbeddingUpdate(
          'study_goals',
          { id: goalId },
          'delete',
          sessionData?.session?.access_token
        );

        await fetchGoals();
      } catch (err) {
        console.error('Error deleting goal:', {
          message: err.message,
          details: err.details,
          hint: err.hint,
          code: err.code,
        });
        setError(err.message || 'Failed to delete goal');
      }
    },
    [user, fetchGoals]
  );

  const filteredGoals = goals.filter((goal) => {
    const matchesSearch =
      goal.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      goal.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' || goal.goal_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return {
    goals,
    loading,
    error,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    filteredGoals,
    fetchGoals,
    saveGoal,
    deleteGoal,
  };
};

export default useGoals;