/**
 * Module: lib/timer/persistence/hydrator.ts
 *
 * Purpose:
 *   - Convert Supabase `active_sessions` rows into engine-friendly hydrated state objects.
 *
 * Responsibilities:
 *   - Apply drift correction to remaining time and normalise persisted values.
 *   - Coerce stored enums/modes to valid engine values.
 *   - Extract persisted topic metadata for the session mirror.
 *
 * Out of scope:
 *   - Performing Supabase queries (callers provide rows).
 *   - Dispatching actions or mutating engine state.
 *
 * Key invariants:
 *   - Returned HydratedState only contains serialisable primitives and safe defaults.
 *
 * Side effects:
 *   - None (pure transformation helpers).
 *
 * Public API:
 *   - toHydratedState: map an ActiveSessionRow to a partial TimerState patch.
 *   - resolveTopicFromRow: derive the currently selected topic, if any.
 */

import { coerceMode, coercePhase, computeRemainingWithDrift, sanitizeTopic, toNumber } from './utils';
import type { ActiveSessionRow, HydratedState, SessionTopic } from './types';
import { sanitizeSettings } from '../engine/state';

export const toHydratedState = (row: ActiveSessionRow): HydratedState => {
  const { remaining, running } = computeRemainingWithDrift(row);
  const mode = coerceMode(row);
  const phase = coercePhase(row);
  const settings = sanitizeSettings(row.pomodoro_settings ?? undefined);

  const customDuration =
    mode === 'custom' ? Math.max(remaining, toNumber(row.initial_time, 0)) : undefined;

  const hydrated: HydratedState = {
    mode,
    phase,
    running,
    remaining,
    completedSessions: Math.max(0, toNumber(row.pomodoro_cycle, 0)),
    settings,
    stats: {
      pauseCount: Math.max(0, toNumber(row.pause_count, 0)),
      pausedSeconds: Math.max(0, toNumber(row.paused_seconds, 0)),
      addedTime: Math.max(0, toNumber(row.added_time, 0)),
    },
    resumeRemaining: row.stored_study_time ?? null,
  };

  if (customDuration !== undefined) {
    hydrated.customDuration = customDuration;
  }

  return hydrated;
};

export const resolveTopicFromRow = (row: ActiveSessionRow): SessionTopic | null => {
  if (!row.topic_id && !row.topic_name) return null;
  return sanitizeTopic({
    topic_id: row.topic_id ?? null,
    name: row.topic_name ?? '',
  });
};
