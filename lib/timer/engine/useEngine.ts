/**
 * Module: lib/timer/engine/useEngine.ts
 *
 * Purpose:
 *   - Provide a React hook that wraps the pure timer reducer with animation-frame ticking.
 *
 * Responsibilities:
 *   - Dispatch reducer actions on control invocations.
 *   - Emit callbacks for ticks, phase changes, and study completions.
 *   - Run a drift-safe tick loop using requestAnimationFrame.
 *
 * Out of scope:
 *   - Persisting state or calling Supabase (handled by higher-level hooks).
 *
 * Key invariants:
 *   - Only the reducer mutates state; this hook simply dispatches events.
 *   - Break presses dispatch the BREAK_PRESS action exactly once per call.
 *
 * Side effects:
 *   - Schedules requestAnimationFrame while the timer is running.
 *
 * Public API:
 *   - useEngine: returns the latest TimerState plus imperative control methods.
 */

import { useCallback, useEffect, useReducer, useRef } from 'react';
import { timerReducer, createInitialState, EngineState } from './reducer';
import type { EngineCallbacks, Mode, Phase, PomodoroSettings, TimerState } from './types';
import { EngineControls, ForcePhaseOptions } from './types';

const toSeconds = (ms: number) => Math.floor(ms / 1000);

const now = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();

export function useEngine(
  initial?: Partial<TimerState>,
  callbacks?: EngineCallbacks,
): EngineControls {
  const [state, dispatch] = useReducer(
    timerReducer,
    initial?.mode ? createInitialState(initial.mode) : createInitialState(),
  );

  const initialRef = useRef<Partial<TimerState> | undefined>(initial);
  const frameRef = useRef<number | null>(null);
  const accumulatorRef = useRef<number>(0);
  const lastTickAtRef = useRef<number | null>(null);
  const pauseStartedAtRef = useRef<number | null>(null);
  const prevStateRef = useRef<EngineState>(state);
  const callbacksRef = useRef<EngineCallbacks | undefined>(callbacks);

  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  useEffect(() => {
    if (!initial) return;
    if (initialRef.current === initial) return;
    initialRef.current = initial;
    dispatch({ type: 'INIT', payload: initial });
  }, [initial]);

  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!state.running) {
      if (intervalRef.current != null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // ensure we never leave a stale interval running
    if (intervalRef.current != null) clearInterval(intervalRef.current);

    intervalRef.current = window.setInterval(() => {
      // 1Hz, one second at a time
      dispatch({ type: 'TICK', payload: { seconds: 1 } });
    }, 1000);

    return () => {
      if (intervalRef.current != null) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [state.running]);

  useEffect(() => {
    const prev = prevStateRef.current;
    if (prev !== state) {
      callbacksRef.current?.onTick?.(state);
      if (prev.phase !== state.phase) {
        callbacksRef.current?.onPhaseChange?.(state.phase, state);
      }
      if (prev.phase === 'study' && prev.phase !== state.phase) {
        callbacksRef.current?.onStudyComplete?.(state.completedSessions, state);
      }
      prevStateRef.current = state;
    }
  }, [state]);

  const start = useCallback(() => {
    const pausedAt = pauseStartedAtRef.current;
    pauseStartedAtRef.current = null;
    const resumeFromPause = pausedAt ? toSeconds(now() - pausedAt) : 0;
    dispatch({ type: 'START', payload: { resumeFromPause } });
  }, []);

  const pause = useCallback(() => {
    if (!state.running) return;
    pauseStartedAtRef.current = now();
    dispatch({ type: 'PAUSE' });
  }, [state.running]);

  const reset = useCallback(() => {
    pauseStartedAtRef.current = null;
    accumulatorRef.current = 0;
    lastTickAtRef.current = null;
    dispatch({ type: 'RESET', payload: { mode: state.mode } });
  }, [state.mode]);

  const skip = useCallback(() => {
    dispatch({ type: 'SKIP' });
  }, []);

  const breakPress = useCallback(() => {
    dispatch({ type: 'BREAK_PRESS' });
  }, []);

  const setSettings = useCallback((patch: Partial<PomodoroSettings>) => {
    dispatch({ type: 'SET_SETTINGS', payload: patch });
  }, []);

  const forcePhase = useCallback(
    (phase: Phase, options?: Omit<ForcePhaseOptions, 'phase'>) => {
      dispatch({ type: 'FORCE_PHASE', payload: { phase, ...(options ?? {}) } });
    },
    [],
  );

  const addTime = useCallback((seconds: number) => {
    dispatch({ type: 'ADD_TIME', payload: { seconds } });
  }, []);

  const setMode = useCallback((mode: Mode) => {
    dispatch({
      type: 'INIT',
      payload: {
        mode,
        phase: 'idle',
        running: false,
        remaining: 0,
        completedSessions: 0,
        stats: { pauseCount: 0, pausedSeconds: 0, addedTime: 0 },
        customDuration: 0,
        resumeRemaining: null,
      },
    });
  }, []);

  return {
    state,
    start,
    pause,
    reset,
    skip,
    breakPress,
    setSettings,
    forcePhase,
    addTime,
    setMode,
  };
}