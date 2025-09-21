/**
 * Module: lib/timer/engine/state.ts
 *
 * Purpose:
 *   - Define the extended engine state shape and helpers shared by the reducer.
 *
 * Responsibilities:
 *   - Provide initial state creation and sanitisation helpers for durations, settings, and stats.
 *   - Expose utility guards (e.g., break-phase detection) for the reducer and transitions.
 *
 * Out of scope:
 *   - Applying timer transitions or ticking logic.
 *   - Running side effects or persistence.
 *
 * Key invariants:
 *   - Durations stored in state are clamped to whole, non-negative seconds.
 *   - EngineState extends TimerState with customDuration and resumeRemaining fields.
 *
 * Side effects:
 *   - None (pure helpers).
 *
 * Public API:
 *   - EngineState, QUICK_BREAK_SECONDS, DEFAULT_POMODORO_SETTINGS, ensureSeconds, ensureCount,
 *     sanitizeSettings, sanitizeStats, createInitialState, isBreakPhase, withSettings.
 */

import type { Mode, Phase, PomodoroSettings, TimerState } from './types';

export type EngineState = TimerState & {
  customDuration: number;
  resumeRemaining: number | null;
};

export const QUICK_BREAK_SECONDS = 5 * 60;

export const DEFAULT_POMODORO_SETTINGS: PomodoroSettings = {
  studyDuration: 25 * 60,
  shortBreakDuration: 5 * 60,
  longBreakDuration: 15 * 60,
  cycles: 4,
};

export const ensureSeconds = (value: number | null | undefined, fallback = 0) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return Math.max(0, fallback);
  return Math.max(0, Math.floor(value));
};

export const ensureCount = (value: number | null | undefined, fallback = 0) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return Math.max(0, fallback);
  return Math.max(0, Math.floor(value));
};

export const sanitizeSettings = (settings?: Partial<PomodoroSettings> | null): PomodoroSettings => {
  if (!settings) return { ...DEFAULT_POMODORO_SETTINGS };
  const studyDuration = ensureSeconds(settings.studyDuration, DEFAULT_POMODORO_SETTINGS.studyDuration);
  const shortBreakDuration = ensureSeconds(settings.shortBreakDuration, DEFAULT_POMODORO_SETTINGS.shortBreakDuration);
  const longBreakDuration = ensureSeconds(settings.longBreakDuration, DEFAULT_POMODORO_SETTINGS.longBreakDuration);
  const cycles = Math.max(1, ensureSeconds(settings.cycles, DEFAULT_POMODORO_SETTINGS.cycles));

  return {
    studyDuration,
    shortBreakDuration,
    longBreakDuration,
    cycles,
  };
};

export const sanitizeStats = (stats?: TimerState['stats'] | null): TimerState['stats'] => ({
  pauseCount: ensureCount(stats?.pauseCount ?? 0),
  pausedSeconds: ensureSeconds(stats?.pausedSeconds ?? 0),
  addedTime: ensureSeconds(stats?.addedTime ?? 0),
});

export const createInitialState = (mode: Mode = 'custom'): EngineState => ({
  mode,
  phase: 'idle',
  running: false,
  remaining: 0,
  completedSessions: 0,
  settings: sanitizeSettings(),
  stats: sanitizeStats(),
  customDuration: 0,
  resumeRemaining: null,
});

export const isBreakPhase = (phase: Phase): boolean => phase === 'short_break' || phase === 'long_break';

export const withSettings = (state: EngineState, settings?: Partial<PomodoroSettings> | null): EngineState => ({
  ...state,
  settings: sanitizeSettings(settings ?? state.settings),
});