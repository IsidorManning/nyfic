/**
 * Module: lib/timer/context/hooks/useHeartbeat.ts
 *
 * Purpose:
 *   - Issue periodic heartbeat RPC calls while a session is running to keep Supabase rows fresh.
 *
 * Responsibilities:
 *   - Ping the `heartbeat_active_session` RPC on start and roughly every 75 seconds while running.
 *   - React to visibility/online events to trigger immediate heartbeats when returning to the tab.
 *
 * Out of scope:
 *   - Managing timer state or persistence beyond heartbeats.
 *
 * Key invariants:
 *   - Only runs when `running` and `activeSessionId` are truthy.
 *
 * Side effects:
 *   - Calls Supabase RPCs and logs errors to the console.
 *
 * Public API:
 *   - useHeartbeat hook executed by the session provider.
 */

'use client';

import { useEffect } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

export const useHeartbeat = (supabase: SupabaseClient, activeSessionId: string | null, running: boolean) => {
  useEffect(() => {
    if (!running || !activeSessionId) return;
    let cancelled = false;
    const pingRef = { inFlight: false };
    const lastPingAtRef = { value: 0 };

    const recordPing = async () => {
      if (pingRef.inFlight) return;
      const nowMs = Date.now();
      if (nowMs - lastPingAtRef.value < 30_000) return;
      pingRef.inFlight = true;
      try {
        const { error } = await supabase.rpc('heartbeat_active_session', { p_id: activeSessionId });
        if (error) {
          console.error('heartbeat error:', error);
        } else if (!cancelled) {
          lastPingAtRef.value = nowMs;
        }
      } finally {
        pingRef.inFlight = false;
      }
    };

    recordPing();
    const interval = setInterval(recordPing, 75_000);

    const onVisibility = () => {
      if (!document.hidden) recordPing();
    };
    const onOnline = () => recordPing();

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
    };
  }, [supabase, running, activeSessionId]);
};