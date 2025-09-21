import { useState, useEffect, type Dispatch, type SetStateAction } from 'react';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export type SessionTodo = {
  id: string | number;
  text: string;
  completed: boolean;
};

type UseSessionDataReturn = {
  sessionNotes: string;
  setSessionNotes: Dispatch<SetStateAction<string>>;
  sessionTodos: SessionTodo[];
  setSessionTodos: Dispatch<SetStateAction<SessionTodo[]>>;
};

export const useSessionData = (activeSessionId: string | null): UseSessionDataReturn => {
  const [sessionNotes, setSessionNotes] = useState<string>('');
  const [sessionTodos, setSessionTodos] = useState<SessionTodo[]>([]);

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
        .maybeSingle<{ notes: string | null; todos: SessionTodo[] | null }>();

      if (!error && data) {
        setSessionNotes(data.notes ?? '');
        setSessionTodos(data.todos ?? []);
      }
    };

    void loadSessionData();
  }, [activeSessionId]);

  return { sessionNotes, setSessionNotes, sessionTodos, setSessionTodos };
};