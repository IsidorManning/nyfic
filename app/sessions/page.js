"use client";
import React, { useEffect, useState } from 'react';
import Timer from '@/components/sessions/Timer';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useSessionEngine } from '@/lib/timer/context/SessionEngineProvider';
import { useSessionData } from '@/lib/timer/context/hooks/useSessionData';
import { useTodoNotes } from '@/lib/timer/context/hooks/useTodoNotes';
import { useNotificationComponent } from '@/lib/TimerContext';

const supabase = createBrowserSupabase();

const SessionsPage = () => {
  const { user } = useAuth();
  const { activeSessionId } = useSessionEngine();
  const [initialDuration, setInitialDuration] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [topicError, setTopicError] = useState('');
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
      <Timer
        initialDuration={initialDuration}
        initialTopic={selectedTopic}
        sessionNotes={sessionNotes}
        onNotesSave={handleNotesSave}
        sessionTodos={sessionTodos}
        onTodosChange={handleTodosChange}
      />
    </main>
  );
};

export default SessionsPage;