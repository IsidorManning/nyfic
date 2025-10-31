/**
 * Module: lib/timer/context/SessionEngineProvider.tsx
 *
 * Purpose:
 *   - Compose the timer engine hook, persistence mirror, and heartbeat into a React context provider.
 *
 * Responsibilities:
 *   - Hydrate engine state from Supabase on mount and keep it mirrored.
 *   - Expose memoised engine controls and session metadata to consumer components.
 *   - Trigger heartbeat RPCs while sessions run.
 *
 * Out of scope:
 *   - Rendering UI (children receive context).
 *   - Implementing reducer logic (delegated to useEngine).
 *
 * Key invariants:
 *   - Context consumers never interact with Supabase directly; they rely on provided controls.
 *   - Provider does not dispatch engine actions on its own except during hydration/reset flows.
 *
 * Side effects:
 *   - Initiates Supabase reads/writes via mirror hooks and heartbeat pings.
 *
 * Public API:
 *   - SessionEngineProvider React component and useSessionEngine hook.
 */

'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useEngine } from '../engine/useEngine';
import { useMirrorHydration } from './hooks/useMirrorHydration';
import { useMirrorSync } from './hooks/useMirrorSync';
import { useHeartbeat } from './hooks/useHeartbeat';
import { useSessionControls, type SessionEngineContextValue } from './hooks/useSessionControls';

export const SessionEngineContext = createContext<SessionEngineContextValue | undefined>(undefined);

export const SessionEngineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const supabase = useMemo(() => createBrowserSupabase(), []);

  const {
    mirror,
    topicRef,
    hydratedState,
    selectedTopic,
    setSelectedTopic,
    activeSessionId,
    initialFocusSeconds,
  } = useMirrorHydration(supabase, user?.id ?? null);

  const engine = useEngine(hydratedState ?? undefined);
  const { state } = engine;

  const { elapsedStudySeconds, lastFinalizedSession, setLastFinalizedSession, finalizeWithOptions, isFinalizing } = useMirrorSync(
    mirror,
    state,
    engine,
    topicRef,
    setSelectedTopic,
    initialFocusSeconds,
  );

  useHeartbeat(supabase, activeSessionId, state.running);
  const value = useSessionControls({
    engine,
    state,
    topicRef,
    selectedTopic,
    setSelectedTopic,
    finalizeWithOptions,
    lastFinalizedSession,
    setLastFinalizedSession,
    elapsedStudySeconds,
    activeSessionId,
    isFinalizing,
  });

  return <SessionEngineContext.Provider value={value}>{children}</SessionEngineContext.Provider>;
};

export const useSessionEngine = () => {
  const ctx = useContext(SessionEngineContext);
  if (!ctx) throw new Error('useSessionEngine must be used within a SessionEngineProvider');
  return ctx;
};
