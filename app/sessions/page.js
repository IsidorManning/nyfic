"use client";
import React, { useEffect, useState } from 'react';
import Timer from '@/components/sessions/Timer';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useSessionEngine } from '@/lib/timer/context/SessionEngineProvider';
import { useSessionData } from '@/lib/timer/context/hooks/useSessionData';
import { useTodoNotes } from '@/lib/timer/context/hooks/useTodoNotes';
import { useNotificationComponent } from '@/lib/TimerContext';
import UpgradeNotice from '@/components/UpgradeNotice';
import { getSessionQuota } from '@/lib/utils/quota/sessionQuota';

const supabase = createBrowserSupabase();

const SessionsPage = () => {
  const { user } = useAuth();
  const { activeSessionId } = useSessionEngine();
  const [initialDuration, setInitialDuration] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [topicError, setTopicError] = useState('');
  const [quota, setQuota] = useState(null);
  const [quotaLoading, setQuotaLoading] = useState(false);
  const { sessionNotes, setSessionNotes, sessionTodos, setSessionTodos } = useSessionData(activeSessionId);
  const { handleNotesSave, handleTodosChange } = useTodoNotes(activeSessionId, setSessionNotes, setSessionTodos);
  const NotificationComponent = useNotificationComponent();

  useEffect(() => {
    let isMounted = true;
    const params = new URLSearchParams(window.location.search);
    const duration = params.get('duration');
    const topicId = params.get('topicId');

    if (duration) {
      setInitialDuration(parseInt(duration) * 60);
    }

    if (topicId && user) {
      // Fetch topic details from Supabase
      const fetchTopic = async () => {
        try {
          const { data, error } = await supabase
            .from('topics')
            .select('*')
            .eq('id', topicId)
            .eq('user_id', user.id)
            .single();
          if (!isMounted) return;
          if (error) {
            console.error('Error fetching topic:', error);
            setTopicError('We could not load the selected topic. Please try again.');
          } else {
            setSelectedTopic(data);
            setTopicError('');
          }
        } catch (error) {
          if (!isMounted) return;
          console.error('Error fetching topic:', error);
          setTopicError('We could not load the selected topic. Please try again.');
        }
      };
      fetchTopic();
    } else if (isMounted) {
      setTopicError('');
    }
    return () => {
      isMounted = false;
    };
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    const fetchQuota = async () => {
      if (!user) return;
      // If there's an active session, we don't need to block; skip heavy work
      setQuotaLoading(true);
      try {
        const q = await getSessionQuota(user.id);
        if (!cancelled) setQuota(q);
      } catch (err) {
        console.error('Failed to load session quota', err);
        if (!cancelled) setQuota(null);
      } finally {
        if (!cancelled) setQuotaLoading(false);
      }
    };
    // Only fetch quota if not actively in a session
    if (user && !activeSessionId) fetchQuota();
    return () => {
      cancelled = true;
    };
  }, [user, activeSessionId]);

  return (
    <main className="min-h-screen bg-main mainflex flex-col items-center justify-center !m-0 !p-0">
      {topicError && (
        <NotificationComponent
          text={topicError}
          icon="alert"
          openText="Dismiss"
          onClick={() => setTopicError('')}
          className="mb-4 max-w-xl"
        />
      )}
      {/* If no active session and user hit limit, show upgrade block */}
      {!activeSessionId && user && quota && isFinite(quota.limit) && quota.remaining <= 0 ? (
        <div className="w-full max-w-2xl px-4">
          <UpgradeNotice
            mode="block"
            plan={quota.plan}
            title="Daily Session Limit Reached"
            message={`You've reached your daily limit of ${quota.limit} sessions on the Free plan.`}
            buttonText="Upgrade to Pro for unlimited sessions"
            className="mt-6"
          />
        </div>
      ) : (
        <>
          {/* Gentle inline nudge when near the limit */}
          {!activeSessionId && user && quota && isFinite(quota.limit) && quota.remaining <= 1 && quota.remaining > 0 && (
            <UpgradeNotice
              mode="inline"
              plan={quota.plan}
              message={`Only ${quota.remaining} session left today on Free. Upgrade for unlimited.`}
              buttonText="Upgrade"
              className="mb-4"
            />
          )}
          <Timer
            initialDuration={initialDuration}
            initialTopic={selectedTopic}
            sessionNotes={sessionNotes}
            onNotesSave={handleNotesSave}
            sessionTodos={sessionTodos}
            onTodosChange={handleTodosChange}
          />
        </>
      )}
    </main>
  );
};

export default SessionsPage;
