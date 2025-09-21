import type { Dispatch, SetStateAction } from 'react';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import type { SessionTodo } from './useSessionData';

const supabase = createBrowserSupabase();

type UseTodoNotesReturn = {
  handleNotesSave: (notes: string) => Promise<void>;
  handleTodosChange: (todos: SessionTodo[]) => Promise<void>;
};

export const useTodoNotes = (
  activeSessionId: string | null,
  setSessionNotes: Dispatch<SetStateAction<string>>,
  setSessionTodos: Dispatch<SetStateAction<SessionTodo[]>>,
): UseTodoNotesReturn => {
  const handleNotesSave = async (notes: string) => {
    setSessionNotes(notes);
    if (activeSessionId) {
      await supabase
        .from('active_sessions')
        .update({ notes })
        .eq('id', activeSessionId);
    }
  };

  const handleTodosChange = async (todos: SessionTodo[]) => {
    setSessionTodos(todos);
    if (activeSessionId) {
      await supabase
        .from('active_sessions')
        .update({ todos })
        .eq('id', activeSessionId);
    }
  };

  return { handleNotesSave, handleTodosChange };
};