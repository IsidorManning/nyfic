/**
 * Compute the best-effort focus seconds from a persisted active session row.
 * - Uses `start_time` as the baseline elapsed time.
 * - Subtracts mirrored `break_time` and `paused_seconds` to approximate active focus.
 * - Adjusts for in-flight pauses or breaks by removing the drift since `last_updated`.
 */

import { parseSupabaseTimestamp } from '@/lib/utils/sessionUtils';
import { coercePhase, toNumber } from '../../persistence/utils';
import type { ActiveSessionRow } from '../../persistence/types';

const clampSeconds = (value: number) => (Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0);

export const computePersistedFocusSeconds = (row: ActiveSessionRow, nowMs = Date.now()): number => {
  const lastUpdated = parseSupabaseTimestamp(row.last_updated ?? row.start_time);
  const lastUpdatedSecondsAgo = lastUpdated ? clampSeconds((nowMs - lastUpdated.getTime()) / 1000) : 0;
  const phase = coercePhase(row);
  const isBreakPhase = phase === 'short_break' || phase === 'long_break';
  const isRunning = Boolean(row.is_running);

  if (row.focus_time != null) {
    const base = clampSeconds(toNumber(row.focus_time, 0));
    if (isRunning && phase === 'study') {
      return base + lastUpdatedSecondsAgo;
    }
    if (isBreakPhase) {
      return Math.max(0, base - lastUpdatedSecondsAgo);
    }
    if (!isRunning && phase === 'study') {
      return Math.max(0, base - lastUpdatedSecondsAgo);
    }
    return base;
  }

  const start = parseSupabaseTimestamp(row.start_time);
  if (!start) return 0;

  const totalElapsed = clampSeconds((nowMs - start.getTime()) / 1000);
  const breakSeconds = clampSeconds(toNumber(row.break_time, 0));
  const pausedSeconds = clampSeconds(toNumber(row.paused_seconds, 0));

  let focusSeconds = Math.max(0, totalElapsed - breakSeconds - pausedSeconds);

  if (!isRunning && phase === 'study') {
    focusSeconds = Math.max(0, focusSeconds - lastUpdatedSecondsAgo);
  } else if (isBreakPhase) {
    focusSeconds = Math.max(0, focusSeconds - lastUpdatedSecondsAgo);
  }

  return focusSeconds;
};
