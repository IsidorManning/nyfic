"use client";
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export default function MentorArchivePage() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const { data: convs } = await supabase
        .from('ai_conversations')
        .select('id, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      const ids = convs?.map(c => c.id) || [];
      if (ids.length === 0) {
        setConversations([]);
        return;
      }
      const { data: msgs } = await supabase
        .from('ai_messages')
        .select('id, conversation_id, message, response, created_at')
        .in('conversation_id', ids)
        .order('created_at', { ascending: true });
      const grouped = convs.map(c => ({
        ...c,
        messages: msgs.filter(m => m.conversation_id === c.id)
      }));
      setConversations(grouped);
    };
    fetchData();
  }, [user]);

  if (!user) return <p className="p-4">Please log in to view archive.</p>;

  return (
    <div className="p-4 space-y-8">
      <h1 className="text-2xl font-bold">Mentor Archive</h1>
      {conversations.length === 0 ? (
        <p className="text-gray-500">No past conversations.</p>
      ) : (
        conversations.map(conv => (
          <div key={conv.id} className="border-b pb-4">
            <p className="text-sm text-gray-500">
              {new Date(conv.created_at).toLocaleString()}
            </p>
            <div className="mt-2 space-y-2">
              {conv.messages.map(m => (
                <div key={m.id} className="space-y-1">
                  {m.message && <p><strong>You:</strong> {m.message}</p>}
                  {m.response && <p className="ml-4"><strong>Mentor:</strong> {m.response}</p>}
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}