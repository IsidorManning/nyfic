/**
 * Module: lib/timer/context/hooks/useMirrorSync.ts
 *
 * Purpose:
 *   - Synchronise engine state with Supabase on every change and handle finalisation flows.
 *
 * Responsibilities:
 *   - Mirror timer state transitions via the persistence adapter.
 *   - Track elapsed study seconds for UI display.
 *   - Finalise sessions automatically when study naturally completes or on explicit reset.
 *
 * Out of scope:
 *   - Rendering UI or mutating reducer state directly (engine controls handle resets).
 *
 * Key invariants:
 *   - Auto-finalisation only triggers once per completed study block.
 *   - Mirror writes never dispatch engine controls.
 *
 * Side effects:
 *   - Calls Supabase through the mirror and resets engine state when finalising.
 *
 * Public API:
 *   - useMirrorSync hook returning elapsed time, finalised session data, and a finalize helper.
 */

'use client';

// After
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
} from 'react';
import type { TimerState, EngineControls } from '../../engine/types';
import type { ActiveSessionMirror } from '../../persistence/activeSessionMirror';
import type { SessionTopic, StudySessionRow } from '../../persistence/types';

export type ResetOptions = { interrupted?: boolean; notes?: string };

export type MirrorSyncResult = {
  elapsedStudySeconds: number;
  lastFinalizedSession: StudySessionRow | null;
  setLastFinalizedSession: (row: StudySessionRow | null) => void;
  finalizeWithOptions: (options?: ResetOptions) => Promise<StudySessionRow | null>;
  isFinalizing: boolean;
};

const normaliseFocus = (value: number | null | undefined) => Math.max(0, Math.floor(value ?? 0));

export const useMirrorSync = (
  mirror: ActiveSessionMirror,
  state: TimerState,
  engine: EngineControls,
  topicRef: MutableRefObject<SessionTopic | null>,   // ← change here
  setSelectedTopic: (topic: SessionTopic | null) => void,
  initialFocusSeconds: number,
): MirrorSyncResult => {
  const [lastFinalizedSession, setLastFinalizedSession] = useState<StudySessionRow | null>(null);
  const initialFocusRef = useRef(normaliseFocus(initialFocusSeconds));
  const [elapsedStudySeconds, setElapsedStudySeconds] = useState(initialFocusRef.current);

  const previousStateRef = useRef<TimerState | null>(null);
  const autoFinalizeRef = useRef(false);
  const finishedSetRef = useRef(false);
  const finalizingRef = useRef(false);
  const [isFinalizing, setIsFinalizing] = useState(false);

  useEffect(() => {
    const next = normaliseFocus(initialFocusSeconds);
    if (initialFocusRef.current !== next) {
      initialFocusRef.current = next;
      setElapsedStudySeconds(next);
    }
  }, [initialFocusSeconds]);

  useEffect(() => {
    const previous = previousStateRef.current;

    // Mirror to DB
    mirror.mirror(previous, state).catch((err) =>
      console.error('Failed to mirror timer state:', err)
    );

    // Natural single-study auto-finalize (custom mode)
    // Note: The reducer transitions directly from study->idle without emitting an
    // intermediate state where remaining===0 while still in 'study'. Detect by phase change.
    if (
      previous &&
      previous.phase === 'study' &&
      state.mode === 'custom' &&
      state.phase === 'idle' &&
      !state.running
    ) {
      autoFinalizeRef.current = true;
    }

    // --- NEW: detect "Pomodoro set finished" in a single, robust check ---
    const totalCycles = Math.max(1, state.settings.cycles);
    const finishedSet =
      state.mode === 'pomodoro' &&
      state.phase === 'idle' &&
      !state.running &&
      state.completedSessions > 0 &&
      state.completedSessions % totalCycles === 0;

    if (finishedSet && !finishedSetRef.current) {
      finishedSetRef.current = true;      // guard: only once per set
      autoFinalizeRef.current = true;
    }
    if (!finishedSet) {
      finishedSetRef.current = false;     // allow next set to finalize later
    }

    // Elapsed study time tracker
    if (previous) {
      if (previous.phase === 'study' && previous.running) {
        const delta = previous.remaining - state.remaining;
        if (delta > 0) setElapsedStudySeconds((v) => v + delta);
      }
      if (previous.phase === 'idle' && state.phase === 'study') {
        if (initialFocusRef.current === 0) {
          setElapsedStudySeconds(0);
          initialFocusRef.current = 0;
        }
      }
    }
    if (state.phase === 'idle') {
      setElapsedStudySeconds(0);
      initialFocusRef.current = 0;
    }

    previousStateRef.current = state;
  }, [mirror, state]);

  useEffect(() => {
    if (!autoFinalizeRef.current) return;
    if (finalizingRef.current) return;
    autoFinalizeRef.current = false;
    finalizingRef.current = true;
    setIsFinalizing(true);

    (async () => {
      try {
        // Instantly show the summary by setting a placeholder row.
        // The real session row (with id) will replace this once finalize resolves.
        setLastFinalizedSession({ id: '' } as StudySessionRow);
        const session = await mirror.finalize(state, { interrupted: false });
        if (session) setLastFinalizedSession(session);
      } catch (err) {
        console.error('Failed to finalize session after completion:', err);
      }
      engine.reset();
      topicRef.current = null;
      setSelectedTopic(null);
      setElapsedStudySeconds(0);
      initialFocusRef.current = 0;
      finalizingRef.current = false;
      setIsFinalizing(false);
    })();
  }, [engine, mirror, state, setSelectedTopic, topicRef]);

  const finalizeWithOptions = useCallback(
    async (options?: ResetOptions) => {
      if (finalizingRef.current) return null;
      finalizingRef.current = true;
      setIsFinalizing(true);
      // Show summary immediately with a placeholder row; update with real row when ready.
      setLastFinalizedSession({ id: '' } as StudySessionRow);
      const result = await mirror.finalize(state, options ?? {});
      if (result) {
        setLastFinalizedSession(result);
      }
      engine.reset();
      topicRef.current = null;
      setSelectedTopic(null);
      setElapsedStudySeconds(0);
      initialFocusRef.current = 0;
      finalizingRef.current = false;
      setIsFinalizing(false);
      return result;
    },
    [engine, mirror, setSelectedTopic, state, topicRef],
  );

  return {
    elapsedStudySeconds,
    lastFinalizedSession,
    setLastFinalizedSession,
    finalizeWithOptions,
    isFinalizing,
  };
};
