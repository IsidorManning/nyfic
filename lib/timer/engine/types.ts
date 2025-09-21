/**
 * Module: lib/timer/engine/types.ts
 *
 * Purpose:
 *   - Define the public types shared across the timer engine, hooks, and context.
 *
 * Responsibilities:
 *   - Describe modes, phases, settings, state, actions, and callback shapes.
 *   - Provide strong typing for reducer dispatch and engine control contracts.
 *
 * Out of scope:
 *   - Implementing runtime behavior or side effects.
 *   - Containing reducer or hook logic.
 *
 * Key invariants:
 *   - Only the reducer mutates the timer state; these types merely describe it.
 *   - Timer events enumerate every action that can reach the reducer.
 *
 * Side effects:
 *   - None (pure type declarations).
 *
 * Public API:
 *   - Mode, Phase, PomodoroSettings, TimerState, TimerEvent, TimerAction, EngineControls, EngineCallbacks.
 */

import type { Dispatch } from 'react';

export type Mode = 'custom' | 'pomodoro';

export type Phase = 'idle' | 'study' | 'short_break' | 'long_break';

export type PomodoroSettings = {
  studyDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  cycles: number;
};

export type TimerStats = {
  pauseCount: number;
  pausedSeconds: number;
  addedTime: number;
};

export type TimerState = {
  mode: Mode;
  phase: Phase;
  running: boolean;
  remaining: number;
  completedSessions: number;
  settings: PomodoroSettings;
  stats: TimerStats;
};

export type TimerEvent =
  | 'INIT'
  | 'START'
  | 'PAUSE'
  | 'RESET'
  | 'TICK'
  | 'SKIP'
  | 'BREAK_PRESS'
  | 'SET_SETTINGS'
  | 'FORCE_PHASE'
  | 'ADD_TIME';

export type ForcePhaseOptions = {
  phase: Phase;
  remaining?: number;
  running?: boolean;
  resumeRemaining?: number | null;
  customDuration?: number | null;
};

export type TimerAction =
  { type: 'INIT'; payload?: Partial<TimerState> & Partial<ForcePhaseOptions> }
  | { type: 'START'; payload?: { duration?: number; resumeFromPause?: number } }
  | { type: 'PAUSE' }
  | { type: 'RESET'; payload?: { mode?: Mode } }
  | { type: 'TICK'; payload?: { seconds?: number } }
  | { type: 'SKIP' }
  | { type: 'BREAK_PRESS' }
  | { type: 'SET_SETTINGS'; payload: Partial<PomodoroSettings> }
  | { type: 'FORCE_PHASE'; payload: ForcePhaseOptions }
  | { type: 'ADD_TIME'; payload: { seconds: number } };

export type TimerDispatch = Dispatch<TimerAction>;

export type EngineCallbacks = {
  onTick?(state: TimerState): void;
  onPhaseChange?(phase: Phase, state: TimerState): void;
  onStudyComplete?(count: number, state: TimerState): void;
};

export type EngineControls = {
  state: TimerState;
  start(): void;
  pause(): void;
  reset(): void;
  skip(): void;
  breakPress(): void;
  setSettings(patch: Partial<PomodoroSettings>): void;
  forcePhase(phase: Phase, options?: Omit<ForcePhaseOptions, 'phase'>): void;
  addTime(seconds: number): void;
  setMode(mode: Mode): void;
};