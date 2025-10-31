/**
 * Module: lib/timer/persistence/types.ts
 *
 * Purpose:
 *   - Centralise shared type definitions for persistence adapters and mirror helpers.
 *
 * Responsibilities:
 *   - Describe Supabase row shapes and context contracts used across persistence modules.
 *   - Extend TimerState with persisted-only fields used during hydration (e.g., resumeRemaining).
 *
 * Out of scope:
 *   - Implementing persistence logic or mutations.
 *
 * Key invariants:
 *   - Types mirror database schemas to keep adapters consistent.
 *
 * Side effects:
 *   - None (type declarations only).
 *
 * Public API:
 *   - StudySessionRow, SessionTopic, ActiveSessionMirrorOptions, HydratedState, ActiveSessionRow, MirrorContext.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Mode, Phase, PomodoroSettings, TimerState } from '../engine/types';

export type StudySessionRow = { id: string;[key: string]: unknown };

export type SessionTopic = {
  topic_id: string | null;  // UUID from topics.topic_id; null when cleared
  name: string;             // display name
};

export type ActiveSessionMirrorOptions = {
  userId: string | null;
  getTopic(): SessionTopic | null;
  onActiveSessionId?(id: string | null): void;
  onHydratedTopic?(topic: SessionTopic | null): void;
};

export type HydratedState = Partial<TimerState> & {
  resumeRemaining?: number | null;
  customDuration?: number;
};

export type ActiveSessionRow = {
  id: string;
  start_time: string;
  current_time: number;
  initial_time: number;
  is_running: boolean;
  phase?: Phase | null;
  is_break: boolean;
  mode?: Mode | null;
  pomodoro_cycle?: number | null;
  pomodoro_settings?: PomodoroSettings | null;
  stored_study_time?: number | null;
  break_time?: number | null;
  focus_time?: number | null;
  pause_count?: number | null;
  paused_seconds?: number | null;
  added_time?: number | null;
  topic_id?: string | null;
  topic_name?: string | null;
  last_updated?: string | null;
};

export type MirrorContext = {
  client: SupabaseClient;
  options: ActiveSessionMirrorOptions;
};

