'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';

export type TopicSortField = 'updated_at' | 'total_study_time' | 'name';
export type TopicSortDirection = 'asc' | 'desc';

export type TopicSortPreference = {
  field: TopicSortField;
  direction: TopicSortDirection;
};

const DEFAULT_SORT: TopicSortPreference = {
  field: 'updated_at',
  direction: 'desc',
};

const LOCAL_STORAGE_KEY = 'sessions.topic.sort';
const supabase = createBrowserSupabase();

const readLocalPreference = (): TopicSortPreference => {
  if (typeof window === 'undefined') return DEFAULT_SORT;
  try {
    const stored = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!stored) return DEFAULT_SORT;
    const parsed = JSON.parse(stored);
    if (parsed && typeof parsed.field === 'string' && typeof parsed.direction === 'string') {
      return {
        field: parsed.field as TopicSortField,
        direction: parsed.direction as TopicSortDirection,
      };
    }
    return DEFAULT_SORT;
  } catch (error) {
    console.warn('Failed to parse topic sort preference', error);
    return DEFAULT_SORT;
  }
};

const persistLocalPreference = (preference: TopicSortPreference) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(preference));
  } catch (error) {
    console.warn('Failed to persist topic sort preference', error);
  }
};

export const useTopicSortPreference = () => {
  const { user } = useAuth() ?? {};
  const [preference, setPreferenceState] = useState<TopicSortPreference>(DEFAULT_SORT);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPreferenceState(readLocalPreference());
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setReady(true);
      return;
    }

    let cancelled = false;

    const loadPreference = async () => {
      try {
        const { data, error } = await supabase
          .from('user_settings')
          .select('sessions_topic_sort')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error && (error as any).code !== '42703') {
          throw error;
        }

        if (!cancelled && data?.sessions_topic_sort) {
          const payload = data.sessions_topic_sort as TopicSortPreference;
          if (payload?.field && payload?.direction) {
            setPreferenceState(payload);
            persistLocalPreference(payload);
          }
        }
      } catch (err) {
        console.error('Failed to load topic sort preference', err);
      } finally {
        if (!cancelled) setReady(true);
      }
    };

    void loadPreference();

    return () => {
      cancelled = true;
    };
  }, [user]);

  const setPreference = useCallback(
    async (next: TopicSortPreference) => {
      setPreferenceState(next);
      persistLocalPreference(next);
      if (!user?.id) return;
      try {
        const { error } = await supabase
          .from('user_settings')
          .upsert(
            {
              user_id: user.id,
              sessions_topic_sort: next,
            },
            { onConflict: 'user_id', ignoreDuplicates: false },
          );
        if (error) {
          throw error;
        }
      } catch (err) {
        console.error('Failed to persist topic sort preference', err);
      }
    },
    [user],
  );

  return {
    preference,
    setPreference,
    ready,
  };
};

export type UseTopicSortPreferenceReturn = ReturnType<typeof useTopicSortPreference>;
