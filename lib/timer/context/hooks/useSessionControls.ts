'use client';

/**
 * Module: lib/timer/context/hooks/useSessionControls.ts
 *
 * Purpose:
 *   - Derive the context value exposed by SessionEngineProvider with memoised controls.
 *
 * Responsibilities:
 *   - Bridge imperative engine controls with session-specific behaviours (topics, finalisation).
 *   - Provide stable callbacks for UI consumers (start, pause, breakPress, etc.).
 *   - Format convenience helpers such as time strings for downstream components.
 *
 * Out of scope:
 *   - Mutating engine state directly (delegated to reducer-driven controls).
 *   - Performing persistence or heartbeat side effects (handled by mirror hooks).
 *
 * Key invariants:
 *   - Exposed controls never bypass the reducer.
 *   - breakPress simply forwards to engine.breakPress without local timers or refs.
 *
 * Side effects:
 *   - Delegates persistence and finalisation via injected helpers.
 *
 * Public API:
 *   - useSessionControls: returns SessionEngineContextValue consumed by the UI tree.
 */

import type { MutableRefObject } from 'react';
import type { Mode, Phase, PomodoroSettings, EngineControls } from '../../engine/types';
import type { SessionTopic, StudySessionRow } from '../../persistence/types';
import type { ResetOptions } from './useMirrorSync';

const formatTimeString = (seconds: number) => {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

type ControlOptions = {
  engine: EngineControls;
  state: EngineControls['state'];
  topicRef: MutableRefObject<SessionTopic | null>;
  selectedTopic: SessionTopic | null;
  setSelectedTopic: (topic: SessionTopic | null) => void;
  finalizeWithOptions: (options?: ResetOptions) => Promise<StudySessionRow | null>;
  lastFinalizedSession: StudySessionRow | null;
  setLastFinalizedSession: (row: StudySessionRow | null) => void;
  elapsedStudySeconds: number;
  activeSessionId: string | null;
  isFinalizing: boolean;
};

type SessionEngineContextValue = {
  state: EngineControls['state'];
  isFinalizing: boolean;
  isCountingStudySeconds: boolean;
  start(): void;
  pause(): void;
  skip(): void;
  breakPress(): void;
  addTime(seconds: number): void;
  setSettings(patch: Partial<PomodoroSettings>): void;
  setMode(mode: Mode): void;
  forcePhase(phase: Phase, options?: { remaining?: number; running?: boolean }): void;
  reset(options?: ResetOptions): Promise<StudySessionRow | null>;
  primeCustomSession(duration: number): void;
  startCustom(duration: number): Promise<void>;
  startPomodoro(settings: PomodoroSettings): Promise<void>;
  selectTopic(topic: SessionTopic | null): void;
  selectedTopic: SessionTopic | null;
  activeSessionId: string | null;
  formatTime(seconds: number): string;
  lastFinalizedSession: StudySessionRow | null;
  clearFinalizedSession(): void;
  elapsedStudySeconds: number;
};

export const useSessionControls = ({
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
}: ControlOptions): SessionEngineContextValue => {
  const isCountingStudySeconds = !isFinalizing && state.running && state.phase === 'study';
  const start = () => engine.start();
  const pause = () => engine.pause();
  const skip = () => engine.skip();
  const breakPress = () => engine.breakPress();
  const addTime = (seconds: number) => {
    if (seconds <= 0) return;
    engine.addTime(seconds);
  };
  const setSettings = (patch: Partial<PomodoroSettings>) => engine.setSettings(patch);
  const forcePhase = (phase: Phase, options?: { remaining?: number; running?: boolean }) => engine.forcePhase(phase, options);
  const setMode = (mode: Mode) => engine.setMode(mode);
  const selectTopic = (topic: SessionTopic | null) => {
    topicRef.current = topic;
    setSelectedTopic(topic);
  };
  const reset = (options?: ResetOptions) => finalizeWithOptions(options);
  const primeCustomSession = (duration: number) => {
    if (duration <= 0) return;
    engine.setMode('custom');
    engine.forcePhase('study', { remaining: duration, running: false, customDuration: duration });
  };
  const startCustom = async (duration: number) => {
    primeCustomSession(duration);
    if (duration > 0) {
      engine.start();
    }
  };
  const startPomodoro = async (settings: PomodoroSettings) => {
    engine.setMode('pomodoro');
    engine.setSettings(settings);
    engine.forcePhase('study', { remaining: settings.studyDuration, running: false });
    engine.start();
  };
  const clearFinalizedSession = () => setLastFinalizedSession(null);

  return {
    state,
    isFinalizing,
    isCountingStudySeconds,
    start,
    pause,
    skip,
    breakPress,
    addTime,
    setSettings,
    setMode,
    forcePhase,
    reset,
    primeCustomSession,
    startCustom,
    startPomodoro,
    selectTopic,
    selectedTopic,
    activeSessionId,
    formatTime: formatTimeString,
    lastFinalizedSession,
    clearFinalizedSession,
    elapsedStudySeconds,
  };
};

export type { SessionEngineContextValue }
