/**
 * Module: lib/timer/engine/transitions.ts
 *
 * Purpose:
 *   - Provide pure helpers that move the engine between phases and apply tick deltas.
 *
 * Responsibilities:
 *   - Normalise inputs and compute deterministic next states for phase changes.
 *   - Handle automatic transitions when phases complete (study/break loops).
 *   - Guard against negative remaining time by clamping within each transition.
 *
 * Out of scope:
 *   - Dispatching reducer actions or managing external side effects.
 *   - Persisting data or triggering UI events.
 *
 * Key invariants:
 *   - Only these helpers may change `phase`, `running`, `remaining`, or `resumeRemaining`.
 *   - In Pomodoro mode, `completedSessions` increases only when a study naturally finishes.
 *
 * Side effects:
 *   - None (pure calculations).
 *
 * Public API:
 *   - applyPhase: move to a desired phase with optional overrides.
 *   - completePhase: advance to the next logical phase when the current one reaches zero.
 *   - applyTick: decrement remaining time with deterministic rollover handling.
 */

import type { Phase } from './types';
import {
  QUICK_BREAK_SECONDS,
  EngineState,
  ensureSeconds,
  isBreakPhase,
  sanitizeSettings,
} from './state';

export type PhaseOptions = {
  remaining?: number;
  running?: boolean;
  resumeRemaining?: number | null;
  customDuration?: number | null;
};

export const applyPhase = (state: EngineState, phase: Phase, options: PhaseOptions = {}): EngineState => {
  const settings = sanitizeSettings(state.settings);
  let remaining = ensureSeconds(options.remaining ?? state.remaining);
  const explicitRunning = options.running ?? null;
  let running = explicitRunning ?? state.running;
  let customDuration = state.customDuration;
  const hasResumeOverride = options.resumeRemaining !== undefined;
  let resumeRemaining = hasResumeOverride
    ? options.resumeRemaining == null
      ? null
      : ensureSeconds(options.resumeRemaining)
    : state.resumeRemaining;

  if (phase === 'idle') {
    const nextRemaining = ensureSeconds(options.remaining ?? 0);
    return {
      ...state,
      phase: 'idle',
      running: false,
      remaining: nextRemaining,
      customDuration: state.mode === 'custom' ? ensureSeconds(options.customDuration ?? 0) : state.customDuration,
      resumeRemaining: null,
      settings,
    };
  }

  if (phase === 'study') {
    if (state.mode === 'pomodoro') {
      remaining = ensureSeconds(options.remaining ?? settings.studyDuration);
    } else {
      if (options.customDuration != null) {
        customDuration = ensureSeconds(options.customDuration);
        remaining = ensureSeconds(options.remaining ?? customDuration);
      } else if (options.remaining != null) {
        remaining = ensureSeconds(options.remaining);
        customDuration = Math.max(customDuration, remaining);
      } else if (state.phase !== 'study' && state.resumeRemaining != null) {
        remaining = ensureSeconds(state.resumeRemaining);
      } else if (state.phase === 'idle' && state.customDuration > 0) {
        remaining = state.customDuration;
      }
    }

    if (!hasResumeOverride) {
      resumeRemaining = null;
    }

    if (explicitRunning == null) {
      running = remaining > 0 ? state.running || state.phase !== 'study' : false;
    }

    return {
      ...state,
      phase: 'study',
      running: running && remaining > 0,
      remaining,
      customDuration: state.mode === 'custom' ? Math.max(customDuration, remaining) : state.customDuration,
      resumeRemaining,
      settings,
    };
  }

  if (state.mode === 'custom') {
    remaining = ensureSeconds(options.remaining ?? QUICK_BREAK_SECONDS);
    if (!hasResumeOverride) {
      if (resumeRemaining == null || resumeRemaining <= 0) {
        resumeRemaining = state.remaining > 0 ? state.remaining : 0;
      } else {
        resumeRemaining = ensureSeconds(resumeRemaining);
      }
    }
    running = explicitRunning ?? remaining > 0;
  } else {
    const defaultBreak = phase === 'short_break' ? settings.shortBreakDuration : settings.longBreakDuration;
    remaining = ensureSeconds(options.remaining ?? defaultBreak);
    running = explicitRunning ?? remaining > 0;
    if (!hasResumeOverride) {
      resumeRemaining = resumeRemaining != null ? ensureSeconds(resumeRemaining) : null;
    }
  }

  return {
    ...state,
    phase,
    running: running && remaining > 0,
    remaining,
    resumeRemaining,
    settings,
  };
};

export const completePhase = (state: EngineState): EngineState => {
  if (state.phase === 'study') {
    if (state.mode === 'custom') {
      return applyPhase(state, 'idle', { remaining: 0, customDuration: 0, running: false });
    }

    const settings = sanitizeSettings(state.settings);
    const nextCompleted = state.completedSessions + 1;
    const isLongBreak = nextCompleted % settings.cycles === 0;
    const nextPhase: Phase = isLongBreak ? 'long_break' : 'short_break';
    const breakDuration = isLongBreak ? settings.longBreakDuration : settings.shortBreakDuration;

    const prepared: EngineState = {
      ...state,
      completedSessions: nextCompleted,
      running: false,
      remaining: 0,
      settings,
    };

    const transitioned = applyPhase(prepared, nextPhase, { remaining: breakDuration, running: breakDuration > 0 });
    return transitioned.remaining === 0 ? completePhase({ ...transitioned, running: false }) : transitioned;
  }

  if (isBreakPhase(state.phase)) {
    // Failsafe: if a Pomodoro set has completed the configured number of
    // study sessions, end the loop by returning to idle regardless of
    // which break phase we're in. This ensures we never continue
    // indefinitely if a long break was skipped or settings changed mid-run.
    if (state.mode === 'pomodoro') {
      const settings = sanitizeSettings(state.settings);
      const reachedSetEnd = settings.cycles > 0 && state.completedSessions >= settings.cycles;
      if (reachedSetEnd && state.completedSessions % settings.cycles === 0) {
        return applyPhase(state, 'idle', { remaining: 0, running: false, resumeRemaining: null });
      }
    }

    if (state.mode === 'custom') {
      const resume = state.resumeRemaining ?? 0;
      if (resume <= 0) {
        return applyPhase(state, 'idle', { remaining: 0, customDuration: 0, running: false, resumeRemaining: null });
      }
      return applyPhase(state, 'study', {
        remaining: resume,
        running: true,
        customDuration: Math.max(state.customDuration, resume),
        resumeRemaining: null,
      });
    }

    const settings = sanitizeSettings(state.settings);

    if (
      state.mode === 'pomodoro' &&
      state.phase === 'long_break' &&
      state.completedSessions > 0 &&
      settings.cycles > 0 &&
      state.completedSessions % settings.cycles === 0
    ) {
      return applyPhase(state, 'idle', { remaining: 0, running: false, resumeRemaining: null });
    }

    const resume = state.resumeRemaining;
    if (resume != null && resume > 0) {
      return applyPhase(state, 'study', { remaining: resume, running: true, resumeRemaining: null });
    }

    const transitioned = applyPhase(state, 'study', { remaining: settings.studyDuration, running: true });
    return transitioned.remaining === 0 ? completePhase({ ...transitioned, running: false }) : transitioned;
  }

  return {
    ...state,
    running: false,
    remaining: 0,
    resumeRemaining: null,
  };
};

export const applyTick = (state: EngineState, seconds: number): EngineState => {
  const amount = ensureSeconds(seconds, 1);
  if (!state.running || amount <= 0) {
    return state.remaining < 0 ? { ...state, remaining: 0 } : state;
  }

  let next = { ...state };
  let remainingSeconds = amount;

  while (remainingSeconds > 0 && next.running) {
    if (next.remaining > remainingSeconds) {
      return { ...next, remaining: next.remaining - remainingSeconds };
    }

    remainingSeconds -= Math.max(1, next.remaining);
    const beforeComplete = next;
    next = { ...next, remaining: 0, running: false };
    const completedPhase = next.phase;
    next = completePhase(next);
    const completedWasBreak = completedPhase !== 'study';
    const wasQuickBreak = completedWasBreak && (beforeComplete.resumeRemaining != null);
    if (wasQuickBreak) {
      remainingSeconds = 0;
    } else if (completedWasBreak && next.mode === 'custom') {
      remainingSeconds = 0;
    }
  }

  return { ...next, remaining: Math.max(0, next.remaining), running: next.running && next.remaining > 0 };
};
