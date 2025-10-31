/**
 * Module: lib/timer/context/hooks/useMirrorHydration.ts
 *
 * Purpose:
 *   - Initialise the active session mirror and hydrate timer state from Supabase.
 *
 * Responsibilities:
 *   - Create a memoised mirror instance tied to the authenticated user.
 *   - Load persisted timer state and topics on mount, exposing them to the provider.
 *   - Track whether hydration has completed and surface the active session id.
 *
 * Out of scope:
 *   - Driving engine controls or dispatching actions.
 *
 * Key invariants:
 *   - Hydration runs exactly once per mirror/user combination unless dependencies change.
 *
 * Side effects:
 *   - Calls Supabase via the mirror to fetch persisted session data.
 *
 * Public API:
 *   - useMirrorHydration hook returning mirror instance, hydrated state, and topic references.
 */

'use client';

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { TimerState } from '../../engine/types';
import { createActiveSessionMirror, type ActiveSessionMirror } from '../../persistence/activeSessionMirror';
import type { SessionTopic } from '../../persistence/types';
import { computePersistedFocusSeconds } from '../utils/computePersistedFocusSeconds';

export type MirrorHydrationState = {
  mirror: ActiveSessionMirror;
  topicRef: RefObject<SessionTopic | null>;
  hydratedState: Partial<TimerState> | null;
  hydrated: boolean;
  setHydratedState: (value: Partial<TimerState> | null) => void;
  setHydrated: (value: boolean) => void;
  selectedTopic: SessionTopic | null;
  setSelectedTopic: (topic: SessionTopic | null) => void;
  activeSessionId: string | null;
  setActiveSessionId: (id: string | null) => void;
  initialFocusSeconds: number;
};

export const useMirrorHydration = (
  supabase: SupabaseClient,
  userId: string | null,
): MirrorHydrationState => {
  const topicRef = useRef<SessionTopic | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<SessionTopic | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [hydratedState, setHydratedState] = useState<Partial<TimerState> | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [initialFocusSeconds, setInitialFocusSeconds] = useState(0);

  const mirror = useMemo<ActiveSessionMirror>(() => {
    return createActiveSessionMirror(supabase, {
      userId,
      getTopic: () => topicRef.current,
      onActiveSessionId: setActiveSessionId,
      onHydratedTopic: (topic) => {
        topicRef.current = topic;
        setSelectedTopic(topic);
      },
    });
  }, [supabase, userId]);

  useEffect(() => {
    let cancelled = false;
    setHydrated(false);
    setInitialFocusSeconds(0);

    const hydrate = async () => {
      if (!userId) {
        setHydratedState(null);
        setHydrated(true);
        topicRef.current = null;
        setSelectedTopic(null);
        setActiveSessionId(null);
        setInitialFocusSeconds(0);
        return;
      }

      try {
        const result = await mirror.hydrate();
        if (cancelled) return;
        if (!result) {
          setHydratedState(null);
          setInitialFocusSeconds(0);
        } else {
          setHydratedState(result.patch ?? null);
          setInitialFocusSeconds(computePersistedFocusSeconds(result.row));
        }
      } finally {
        if (!cancelled) setHydrated(true);
      }
    };

    hydrate();

    return () => {
      cancelled = true;
    };
  }, [mirror, userId]);

  return {
    mirror,
    topicRef,
    hydratedState,
    hydrated,
    setHydratedState,
    setHydrated,
    selectedTopic,
    setSelectedTopic,
    activeSessionId,
    setActiveSessionId,
    initialFocusSeconds,
  };
};
