/**
 * Module: lib/timer/persistence/activeSessionMirror.ts
 *
 * Purpose:
 *   - Synchronise the in-memory timer engine with the `active_sessions` table and hydrate state on load.
 *
 * Responsibilities:
 *   - Hydrate the engine from Supabase on mount (via hydrate()).
 *   - Mirror state changes with throttled updates while respecting phase/running deltas.
 *   - Finalise sessions, update goals, and clear active rows when the engine resets.
 *
 * Out of scope:
 *   - Driving timer transitions (engine reducer controls behaviour).
 *   - Emitting UI updates directly (context consumers handle rendering).
 *
 * Key invariants:
 *   - Persistence mirrors engine state but never issues engine control actions.
 *   - Time writes are throttled except for immediate updates on phase/running changes.
 *
 * Side effects:
 *   - Performs Supabase reads/writes and logs errors to the console.
 *
 * Public API:
 *   - createActiveSessionMirror: returns helpers { hydrate, mirror, finalize, setActiveSessionId }.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { parseSupabaseTimestamp } from '@/lib/utils/sessionUtils';
import type { TimerState } from '../engine/types';
import {
  ActiveSessionMirrorOptions,
  ActiveSessionRow,
  HydratedState,
  StudySessionRow,
} from './types';
import { nowIso, sanitizeTopic, toNumber, phaseIsBreak, buildTopicPayload } from './utils';
import {
  createRefs,
  mergeTopic,
  resetRefs,
  shouldWriteTime,
  updateBreakAccumulation,
  updateFocusAccumulation,
  MirrorRefs,
} from './refs';
import { toHydratedState, resolveTopicFromRow } from './hydrator';
import { finalizeSession } from './finalize';

const ACTIVE_SESSION_MAX_AGE_HOURS = 12;
const ACTIVE_SESSION_MAX_AGE_MS = ACTIVE_SESSION_MAX_AGE_HOURS * 3_600_000;

const isActiveSessionStale = (startTime?: string | Date | null) => {
  const normalized = parseSupabaseTimestamp(startTime);
  if (!normalized) return false;
  return Date.now() - normalized.getTime() > ACTIVE_SESSION_MAX_AGE_MS;
};

type HydrationResult = {
  patch: HydratedState;
  row: ActiveSessionRow;
};

const ensureActiveSession = async (
  client: SupabaseClient,
  options: ActiveSessionMirrorOptions,
  refs: MirrorRefs,
  state: TimerState,
) => {
  if (refs.activeSessionId || !options.userId) return;

  const topic = sanitizeTopic(options.getTopic());
  const start = new Date();
  refs.sessionStart = start;
  refs.accumulatedBreak = 0;
  refs.accumulatedFocus = 0;
  refs.breakCarryoverMs = 0;
  refs.focusCarryoverMs = 0;
  refs.lastMirrorAt = Date.now();

  const payload = {
    user_id: options.userId,
    start_time: start.toISOString(),
    last_updated: start.toISOString(),
    current_time: state.remaining,
    initial_time: state.remaining,
    is_running: state.running,
    is_break: phaseIsBreak(state.phase),
    phase: state.phase,
    mode: state.mode,
    pomodoro_cycle: state.completedSessions,
    pomodoro_settings: state.mode === 'pomodoro' ? state.settings : null,
    stored_study_time: null,
    break_time: 0,
    focus_time: 0,
    pause_count: state.stats.pauseCount,
    paused_seconds: state.stats.pausedSeconds,
    added_time: state.stats.addedTime,
    ...buildTopicPayload(topic),
  };

  const { data, error } = await client
    .from('active_sessions')
    .insert(payload)
    .select('id')
    .maybeSingle<{ id: string }>();

  if (error) {
    if (error.code === '23505' && options.userId) {
      const { data: existing, error: fetchError } = await client
        .from('active_sessions')
        .select(
          `id, start_time, break_time, focus_time, pause_count, paused_seconds, added_time,
           topic_id, topic_name`,
        )
        .eq('user_id', options.userId)
        .order('last_updated', { ascending: false })
        .limit(1)
        .maybeSingle<ActiveSessionRow>();

      if (!fetchError && existing) {
        if (isActiveSessionStale(existing.start_time)) {
          console.warn(
            'Discarding stale active session that exceeded client hard cap; starting fresh.',
            { startTime: existing.start_time, userId: options.userId },
          );
          await client.from('active_sessions').delete().eq('id', existing.id);
          refs.activeSessionId = null;
          refs.sessionStart = null;
          return ensureActiveSession(client, options, refs, state);
        }

        refs.activeSessionId = String(existing.id);
        refs.sessionStart = parseSupabaseTimestamp(existing.start_time);
        refs.accumulatedBreak = Math.max(0, toNumber(existing.break_time, 0));
        refs.accumulatedFocus = Math.max(0, toNumber(existing.focus_time, 0));
        refs.breakCarryoverMs = 0;
        refs.focusCarryoverMs = 0;
        refs.lastMirrorAt = Date.now();
        refs.topic = resolveTopicFromRow(existing);
        options.onActiveSessionId?.(refs.activeSessionId);
        options.onHydratedTopic?.(refs.topic);
        return;
      }

      console.error('Failed to hydrate existing active session after duplicate:', fetchError);
    } else {
      console.error('Failed to create active session:', error);
    }
    refs.sessionStart = null;
    return;
  }

  refs.activeSessionId = data?.id ? String(data.id) : null;
  refs.topic = topic;
  options.onActiveSessionId?.(refs.activeSessionId);
};

export const createActiveSessionMirror = (client: SupabaseClient, options: ActiveSessionMirrorOptions) => {
  const refs = createRefs();

  const setActiveSessionId = (id: string | null) => {
    refs.activeSessionId = id;
    options.onActiveSessionId?.(id);
  };

  const hydrate = async (): Promise<HydrationResult | null> => {
    if (!options.userId) {
      resetRefs(refs);
      options.onHydratedTopic?.(null);
      return null;
    }

    const { data, error } = await client
      .from('active_sessions')
      .select(
        `id, start_time, current_time, initial_time, is_running, phase, is_break, mode, pomodoro_cycle,
         pomodoro_settings, stored_study_time, break_time, focus_time, pause_count, paused_seconds, added_time,
         topic_id, topic_name, last_updated`,
      )
      .eq('user_id', options.userId)
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle<ActiveSessionRow>();

    if (error) {
      if (error.code !== 'PGRST116') {
        console.error('Failed to hydrate active session:', error);
      }
      resetRefs(refs);
      options.onHydratedTopic?.(null);
      return null;
    }

    if (!data) {
      resetRefs(refs);
      options.onHydratedTopic?.(null);
      return null;
    }

    setActiveSessionId(String(data.id));
    refs.topic = resolveTopicFromRow(data);
    options.onHydratedTopic?.(refs.topic);

    refs.sessionStart = parseSupabaseTimestamp(data.start_time);
    refs.accumulatedBreak = Math.max(0, toNumber(data.break_time, 0));
    refs.accumulatedFocus = Math.max(0, toNumber(data.focus_time, 0));
    refs.breakCarryoverMs = 0;
    refs.focusCarryoverMs = 0;
    refs.lastMirrorAt = Date.now();

    return {
      patch: toHydratedState(data),
      row: data,
    };
  };

  const mirror = async (previous: TimerState | null, next: TimerState) => {
    if (!options.userId) return;
    if (next.phase === 'idle' && !next.running) return;

    await ensureActiveSession(client, options, refs, next);
    if (!refs.activeSessionId) return;

    const updates: Record<string, unknown> = {};
    const topic = sanitizeTopic(options.getTopic());

    if (!previous || previous.mode !== next.mode) {
      updates.mode = next.mode;
    }

    if (!previous || previous.phase !== next.phase) {
      updates.phase = next.phase;
      updates.is_break = phaseIsBreak(next.phase);
    }

    if (!previous || previous.running !== next.running) {
      updates.is_running = next.running;
    }

    if (!previous || previous.completedSessions !== next.completedSessions) {
      updates.pomodoro_cycle = next.completedSessions;
    }

    if (!previous || previous.stats.pauseCount !== next.stats.pauseCount) {
      updates.pause_count = next.stats.pauseCount;
    }

    if (!previous || previous.stats.pausedSeconds !== next.stats.pausedSeconds) {
      updates.paused_seconds = next.stats.pausedSeconds;
    }

    if (!previous || previous.stats.addedTime !== next.stats.addedTime) {
      updates.added_time = next.stats.addedTime;
    }

    if (next.mode === 'pomodoro') {
      const prevSettings = previous?.settings ? { ...previous.settings } : null;
      if (!prevSettings || JSON.stringify(prevSettings) !== JSON.stringify(next.settings)) {
        updates.pomodoro_settings = next.settings;
      }
    } else {
      updates.pomodoro_settings = null;
    }

    mergeTopic(updates, refs, topic, options);

    if (next.mode === 'custom' && next.phase === 'short_break' && previous?.phase !== 'short_break') {
      updates.stored_study_time = previous?.remaining ?? next.remaining;
    }

    if (next.mode === 'custom' && previous?.phase === 'short_break' && next.phase === 'study') {
      updates.stored_study_time = null;
    }

    const mirrorNow = Date.now();
    const lastMirrorAt = refs.lastMirrorAt || mirrorNow;
    const elapsedMs = Math.max(0, mirrorNow - lastMirrorAt);
    refs.lastMirrorAt = mirrorNow;

    updateFocusAccumulation(refs, previous, next, updates, elapsedMs);
    updateBreakAccumulation(refs, previous, next, updates, elapsedMs);

    if (shouldWriteTime(previous, next, refs)) {
      updates.current_time = Math.max(0, Math.floor(next.remaining));
      refs.lastWriteAt = Date.now();
    }

    if (!previous || (previous.phase === 'idle' && next.phase !== 'idle')) {
      updates.initial_time = Math.max(0, Math.floor(next.remaining));
    }

    if (Object.keys(updates).length > 0) {
      updates.last_updated = nowIso();
      const { error } = await client
        .from('active_sessions')
        .update(updates)
        .eq('id', refs.activeSessionId);
      if (error) {
        console.error('Failed to mirror active session:', error);
      }
    }

  };

  const finalize = async (
    next: TimerState,
    opts: { interrupted?: boolean; notes?: string } = {},
  ): Promise<StudySessionRow | null> => {
    const session = await finalizeSession(client, options, refs, next, opts);
    if (session) {
      setActiveSessionId(null);
      options.onHydratedTopic?.(null);
    }
    return session;
  };

  return {
    hydrate,
    mirror,
    finalize,
    getActiveSessionId: () => refs.activeSessionId,
  };
};

export type ActiveSessionMirror = ReturnType<typeof createActiveSessionMirror>;
