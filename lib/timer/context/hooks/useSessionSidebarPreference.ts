'use client';

import { useState, useEffect, useCallback } from 'react';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useAuth } from '@/lib/AuthContext';

const supabase = createBrowserSupabase();
const LOCAL_STORAGE_KEY = 'sessions.sidebar.pinned';

export const useSessionSidebarPreference = () => {
  const { user } = useAuth() ?? {};
  const [pinned, setPinned] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadPreference = async () => {
      if (typeof window === 'undefined') {
        setReady(true);
        return;
      }

      const fallback = () => {
        const stored = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        return stored === 'true';
      };

      if (!user) {
        if (!cancelled) {
          setPinned(fallback());
          setReady(true);
        }
        return;
      }

      try {
        const { data, error } = await supabase
          .from('user_settings')
          .select('sessions_sidebar_pinned')
          .eq('user_id', user.id)
          .maybeSingle();

        if (cancelled) return;

        if (error && (error as any).code !== '42703') {
          console.error('Failed to load sidebar preference', error);
        }

        if (typeof data?.sessions_sidebar_pinned === 'boolean') {
          setPinned(data.sessions_sidebar_pinned);
          window.localStorage.setItem(
            LOCAL_STORAGE_KEY,
            String(data.sessions_sidebar_pinned),
          );
        } else {
          const stored = fallback();
          setPinned(stored);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to resolve sidebar preference', err);
          setPinned(fallback());
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    };

    void loadPreference();

    return () => {
      cancelled = true;
    };
  }, [user]);

  const persist = useCallback(
    async (next: boolean) => {
      setPinned(next);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(LOCAL_STORAGE_KEY, String(next));
      }
      if (!user) return;
      try {
        const { error } = await supabase
          .from('user_settings')
          .upsert(
            { user_id: user.id, sessions_sidebar_pinned: next },
            { onConflict: 'user_id', ignoreDuplicates: false },
          );
        if (error) {
          console.error('Failed to persist sidebar preference', error);
        }
      } catch (err) {
        console.error('Failed to persist sidebar preference', err);
      }
    },
    [user],
  );

  return {
    pinned,
    setPinned: persist,
    ready,
  };
};
