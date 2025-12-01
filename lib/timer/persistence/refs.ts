/**
 * Module: lib/timer/persistence/refs.ts
 *
 * Purpose:
 *   - Maintain mutable reference data used by the active session mirror between sync cycles.
 *
 * Responsibilities:
 *   - Track throttling timestamps, accumulated break time, and the current topic selection.
 *   - Provide helpers for determining when to write updates and how to merge topic changes.
 *
 * Out of scope:
 *   - Executing Supabase writes (handled by the mirror) or mutating engine state.
 *
 * Key invariants:
 *   - UPDATE_INTERVAL_MS defines the minimum delay between mirrored time writes.
 *   - Topic references remain in sync with consumer callbacks (onHydratedTopic).
 *
 * Side effects:
 *   - None directly; exported helpers mutate the refs object supplied by the mirror.
 *
 * Public API:
 *   - createRefs, resetRefs, mergeTopic, updateBreakAccumulation, shouldWriteTime, resolveSessionTopic.
 */

import type { TimerState } from '../engine/types';
import { buildTopicPayload, phaseIsBreak, sanitizeTopic } from './utils';
import type { ActiveSessionMirrorOptions, SessionTopic } from './types';

export const UPDATE_INTERVAL_MS = 15_000;

export type MirrorRefs = {
  activeSessionId: string | null;
  sessionStart: Date | null;
  lastWriteAt: number;      // ms timestamp of last time write
  lastMirrorAt: number;     // ms timestamp of last mirror run
  accumulatedBreak: number; // whole seconds of break already persisted
  breakCarryoverMs: number; // sub-second remainder to carry across calls
  accumulatedFocus: number; // whole seconds of focus already persisted
  focusCarryoverMs: number; // sub-second remainder to carry across calls
  topic: SessionTopic | null;
};

export const createRefs = (): MirrorRefs => ({
  activeSessionId: null,
  sessionStart: null,
  lastWriteAt: 0,
  // Initialize to "now" so first mirror doesn't see a giant delta
  lastMirrorAt: Date.now(),
  accumulatedBreak: 0,
  breakCarryoverMs: 0,
  accumulatedFocus: 0,
  focusCarryoverMs: 0,
  topic: null,
});

export const resetRefs = (refs: MirrorRefs) => {
  refs.activeSessionId = null;
  refs.sessionStart = null;
  refs.accumulatedBreak = 0;
  refs.breakCarryoverMs = 0;
  refs.accumulatedFocus = 0;
  refs.focusCarryoverMs = 0;
  refs.lastWriteAt = 0;
  // Same reasoning as createRefs: avoid huge deltas
  refs.lastMirrorAt = Date.now();
  refs.topic = null;
};

const topicHasChanged = (prev: SessionTopic | null, next: SessionTopic | null) => {
  if (!prev && !next) return false;
  if (!prev || !next) return true;
  return prev.topic_id !== next.topic_id || prev.name !== next.name;
};

export const mergeTopic = (
  updates: Record<string, unknown>,
  refs: MirrorRefs,
  nextTopic: SessionTopic | null,
  options: ActiveSessionMirrorOptions,
) => {
  if (topicHasChanged(refs.topic, nextTopic)) {
    Object.assign(updates, buildTopicPayload(nextTopic));
    refs.topic = nextTopic;
    options.onHydratedTopic?.(nextTopic);
  }
};

/**
 * Accumulate break time using wall-clock ms since last mirror.
 * - We credit time only if the *previous* state was a running break.
 * - We carry sub-second remainders in `breakCarryoverMs` to avoid drift.
 * - We write the total seconds (accumulatedBreak) whenever it increases.
 */
export function updateBreakAccumulation(
  refs: MirrorRefs,
  previous: TimerState | null,
  next: TimerState,
  updates: Record<string, unknown>,
) {
  const now = Date.now();
  const last = refs.lastMirrorAt || now;
  const dtMs = Math.max(0, now - last);

  const prevWasRunningBreak = !!previous && phaseIsBreak(previous.phase) && previous.running === true;

  if (!prevWasRunningBreak) {
    // Not in a running break before this mirror -> drop any sub-second carryover
    refs.breakCarryoverMs = 0;
    return;
  }

  // Add elapsed ms to the carryover bucket
  refs.breakCarryoverMs += dtMs;

  // Convert whole seconds to accumulatedBreak; keep the remainder
  const whole = Math.floor(refs.breakCarryoverMs / 1000);
  if (whole > 0) {
    refs.accumulatedBreak += whole;
    refs.breakCarryoverMs -= whole * 1000;

    // Persist total break seconds so far
    updates.break_time = refs.accumulatedBreak;
  }
}

export function updateFocusAccumulation(
  refs: MirrorRefs,
  previous: TimerState | null,
  next: TimerState,
  updates: Record<string, unknown>,
) {
  const now = Date.now();
  const last = refs.lastMirrorAt || now;
  const dtMs = Math.max(0, now - last);

  const prevWasRunningStudy = !!previous && previous.phase === 'study' && previous.running === true;

  if (!prevWasRunningStudy) {
    refs.focusCarryoverMs = 0;
    return;
  }

  refs.focusCarryoverMs += dtMs;
  const whole = Math.floor(refs.focusCarryoverMs / 1000);
  if (whole > 0) {
    refs.accumulatedFocus += whole;
    refs.focusCarryoverMs -= whole * 1000;
    updates.focus_time = refs.accumulatedFocus;
  }
}

export const shouldWriteTime = (previous: TimerState | null, next: TimerState, refs: MirrorRefs) => {
  const nowMs = Date.now();
  if (!previous) return true;
  if (previous.phase !== next.phase) return true;
  if (previous.running !== next.running) return true;
  if (next.remaining === 0) return true;
  return nowMs - refs.lastWriteAt >= UPDATE_INTERVAL_MS;
};

export const resolveSessionTopic = (options: ActiveSessionMirrorOptions, refs: MirrorRefs): SessionTopic | null => {
  const topic = sanitizeTopic(options.getTopic());
  if (topic) return topic;
  return refs.topic;
};
