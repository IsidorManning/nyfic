import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { getNotionCredentials, getMappings } from '@/lib/utils/notionUtils';
import { fetchWithAuth } from '@/lib/utils/apiUtils';

// Hook exposing helpers and state for Notion authentication/mappings.
export default function useNotionAuth() {
  const { user } = useAuth();
  const [credential, setCredential] = useState(null); // stored Notion credential
  const [mappings, setMappings] = useState([]); // saved property mappings

  // When the logged-in user changes, load their credential and mappings.
  // Reload credential from Supabase.
  const refresh = useCallback(async () => {
    if (!user) return;
    const { data } = await getNotionCredentials(user.id);
    setCredential(data);
  }, [user]);

  // Reload mappings from Supabase.
  const refreshMappings = useCallback(async () => {
    if (!user) return;
    const { data } = await getMappings(user.id);
    setMappings(data || []);
  }, [user]);

  useEffect(() => {
    if (user) {
      refresh();
      refreshMappings();
    } else {
      setCredential(null);
      setMappings([]);
    }
  }, [user, refresh, refreshMappings]);

  // Save a new Notion token via the connect API.
  const connect = async (token) => {
    const res = await fetchWithAuth('/api/notion/connect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Failed to connect');
    setCredential(json.credential);
    return json.credential;
  };

  // Remove stored credentials through the API.
  const disconnect = async () => {
    const res = await fetchWithAuth('/api/notion/connect', { method: 'DELETE' });
    if (!res.ok) {
      const j = await res.json();
      throw new Error(j.error || 'Failed to disconnect');
    }
    setCredential(null);
  };

  return { credential, mappings, refresh, refreshMappings, connect, disconnect };
}
