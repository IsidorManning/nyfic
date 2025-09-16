"use client";
import React, { useEffect, useState } from 'react';
import Timer from '@/components/sessions/Timer';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useSession } from '@/lib/hooks/sessions/useSessionContext';
import { useSessionData } from '@/lib/hooks/sessions/useSessionData';
import { useTodoNotes } from '@/lib/hooks/sessions/useTodoNotes';

const supabase = createBrowserSupabase();

const SessionsPage = () => {
  const { user } = useAuth();
  const { activeSessionId } = useSession();
  const [initialDuration, setInitialDuration] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const { sessionNotes, setSessionNotes, sessionTodos, setSessionTodos } = useSessionData(activeSessionId);
  const { handleNotesSave, handleTodosChange } = useTodoNotes(activeSessionId, setSessionNotes, setSessionTodos);

  useEffect(() => {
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
          if (!error) setSelectedTopic(data);
        } catch (error) {
          console.error('Error fetching topic:', error);
        }
      };
      fetchTopic();
    }
  }, [user]);

  return (
    <main className="min-h-screen bg-main mainflex flex-col items-center justify-center !m-0 !p-0">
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