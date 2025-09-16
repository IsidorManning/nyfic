import { useState, useEffect } from 'react';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export const useSessionData = (activeSessionId) => {
  const [sessionNotes, setSessionNotes] = useState('');
  const [sessionTodos, setSessionTodos] = useState([]);

  useEffect(() => {
    if (!activeSessionId) {
      setSessionNotes('');
      setSessionTodos([]);
      return;
    }
    const loadSessionData = async () => {
      const { data, error } = await supabase
        .from('active_sessions')
        .select('notes, todos')
        .eq('id', activeSessionId)
        .maybeSingle();
      if (!error && data) {
        setSessionNotes(data.notes || '');
        setSessionTodos(data.todos || []);
      }
    };
    loadSessionData();
  }, [activeSessionId]);

  return { sessionNotes, setSessionNotes, sessionTodos, setSessionTodos };
};