/**
 * Module: lib/timer/engine/hydrate.ts
 *
 * Purpose:
 *   - Merge persisted or externally provided timer state into the in-memory engine state.
 *
 * Responsibilities:
 *   - Clamp incoming values to safe ranges while preserving existing state where patches omit fields.
 *   - Normalise settings and stats before they reach the reducer.
 *
 * Out of scope:
 *   - Triggering transitions or side effects; callers dispatch INIT to apply hydration.
 *
 * Key invariants:
 *   - Hydration never starts the timer automatically; running remains false when remaining is zero.
 *   - Completed session counts remain non-negative integers.
 *
 * Side effects:
 *   - None (pure function).
 *
 * Public API:
 *   - hydrateState: return a new EngineState after applying an optional patch.
 */

import { EngineState, ensureCount, ensureSeconds, sanitizeSettings, sanitizeStats } from './state';

export const hydrateState = (state: EngineState, patch?: Partial<EngineState>): EngineState => {
  if (!patch) return state;

  const settings = sanitizeSettings(patch.settings ?? state.settings);
  const stats = sanitizeStats(patch.stats ?? state.stats);
  const mode = patch.mode ?? state.mode;
  const phase = patch.phase ?? state.phase;
  const running = patch.running ?? state.running;
  const remaining = ensureSeconds(patch.remaining ?? state.remaining);
  const completedSessions = ensureCount(patch.completedSessions ?? state.completedSessions);
  const customDuration =
    mode === 'custom'
      ? ensureSeconds(patch.customDuration ?? Math.max(state.customDuration, remaining))
      : state.customDuration;
  const resumeRemaining =
    patch.resumeRemaining === undefined
      ? state.resumeRemaining
      : patch.resumeRemaining == null
        ? null
        : ensureSeconds(patch.resumeRemaining);

  return {
    ...state,
    ...patch,
    mode,
    phase,
    running: running && (phase === 'idle' ? false : remaining > 0 ? running : false),
    remaining,
    completedSessions,
    settings,
    stats,
    customDuration,
    resumeRemaining,
  };
};