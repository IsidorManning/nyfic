import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export const useTodoNotes = (activeSessionId, setSessionNotes, setSessionTodos) => {
  const handleNotesSave = async (notes) => {
    setSessionNotes(notes);
    if (activeSessionId) {
      await supabase
        .from('active_sessions')
        .update({ notes })
        .eq('id', activeSessionId);
    }
  };

  const handleTodosChange = async (todos) => {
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