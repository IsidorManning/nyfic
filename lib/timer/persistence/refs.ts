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

export const UPDATE_INTERVAL_MS = 7_000;

export type MirrorRefs = {
  activeSessionId: string | null;
  sessionStart: Date | null;
  lastWriteAt: number;
  lastMirrorAt: number;
  accumulatedBreak: number;
  topic: SessionTopic | null;
};

export const createRefs = (): MirrorRefs => ({
  activeSessionId: null,
  sessionStart: null,
  lastWriteAt: 0,
  lastMirrorAt: 0,
  accumulatedBreak: 0,
  topic: null,
});

export const resetRefs = (refs: MirrorRefs) => {
  refs.activeSessionId = null;
  refs.sessionStart = null;
  refs.accumulatedBreak = 0;
  refs.lastWriteAt = 0;
  refs.lastMirrorAt = 0;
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

export const updateBreakAccumulation = (
  refs: MirrorRefs,
  previous: TimerState | null,
  next: TimerState,
  updates: Record<string, unknown>,
) => {
  if (!previous || !phaseIsBreak(previous.phase) || !previous.running) return;
  const elapsed = Math.max(0, Math.floor((Date.now() - refs.lastMirrorAt) / 1000));
  if (elapsed <= 0) return;
  refs.accumulatedBreak += elapsed;
  updates.break_time = refs.accumulatedBreak;
};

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