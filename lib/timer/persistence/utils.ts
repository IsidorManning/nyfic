/**
 * Module: lib/timer/persistence/utils.ts
 *
 * Purpose:
 *   - Provide shared helper utilities for persistence modules (mirrors, hydrators, finalisers).
 *
 * Responsibilities:
 *   - Offer parsing, coercion, and sanitisation helpers for Supabase row fields.
 *   - Compute drift-adjusted remaining time based on timestamps.
 *   - Normalise topic payloads when mirroring state.
 *
 * Out of scope:
 *   - Holding state or invoking Supabase operations directly.
 *
 * Key invariants:
 *   - All conversions guard against invalid values and fall back safely.
 *
 * Side effects:
 *   - Logs warnings when encountering invalid topic identifiers.
 *
 * Public API:
 *   - Utility functions (phaseIsBreak, toNumber, computeRemainingWithDrift, etc.) used across persistence.
 */

import { parseSupabaseTimestamp, validateTopicId } from '@/lib/utils/sessionUtils';
import type { Mode, Phase, PomodoroSettings } from '../engine/types';
import { sanitizeSettings } from '../engine/state';
import type { ActiveSessionRow, SessionTopic } from './types';

export const phaseIsBreak = (phase: Phase) => phase === 'short_break' || phase === 'long_break';

export const toNumber = (value: unknown, fallback = 0) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const sanitizeTopic = (topic: SessionTopic | null): SessionTopic | null => {
  if (!topic) return null;
  const topicId = topic.topic_id;
  return {
    topic_id: topic.topic_id ?? null,
    name: topic.name ?? '',
  };
};

export const nowIso = () => new Date().toISOString();

export const parseSettings = (value: unknown): PomodoroSettings | null => {
  if (!value || typeof value !== 'object') return null;
  return sanitizeSettings(value as PomodoroSettings);
};

export const computeRemainingWithDrift = (row: ActiveSessionRow) => {
  let remaining = Math.max(0, toNumber(row.current_time, 0));
  if (!row.is_running || remaining <= 0) {
    return { remaining, running: false };
  }

  const lastUpdated = parseSupabaseTimestamp(row.last_updated ?? row.start_time);
  if (!lastUpdated) {
    return { remaining, running: remaining > 0 };
  }

  const elapsed = Math.floor((Date.now() - lastUpdated.getTime()) / 1000);
  if (elapsed > 0) {
    remaining = Math.max(0, remaining - elapsed);
  }

  return { remaining, running: remaining > 0 };
};

export const buildTopicPayload = (topic: SessionTopic | null) => {
  if (!topic) return { topic_id: null, topic_name: null };
  const candidate = topic.topic_id;
  let topicId: string | null = null;
  if (candidate) {
    try {
      topicId = validateTopicId(candidate);
    } catch (err) {
      console.warn('Ignoring invalid topic id:', candidate, err);
      topicId = null;
    }
  }
  return {
    topic_id: topicId,
    topic_name: topic.name ?? null,
  };
};

export const coercePhase = (row: ActiveSessionRow): Phase => {
  if (row.phase) return row.phase;
  return row.is_break ? 'short_break' : 'study';
};

export const coerceMode = (row: ActiveSessionRow): Mode => {
  if (row.mode === 'pomodoro') return 'pomodoro';
  if (row.mode === 'custom') return 'custom';
  return row.phase && row.phase !== 'study' ? 'pomodoro' : 'custom';
};

export const defaultStats = () => ({ pauseCount: 0, pausedSeconds: 0, addedTime: 0 });