/**
 * Module: lib/timer/engine/reducer.ts
 *
 * Purpose:
 *   - Implement the finite state machine that powers the study timer.
 *
 * Responsibilities:
 *   - Interpret TimerAction events and return the next EngineState immutably.
 *   - Delegate phase mutations and ticking math to transition helpers.
 *   - Enforce invariants (e.g., quick break semantics, pause tracking).
 *
 * Out of scope:
 *   - Handling I/O, persistence, or side effects (hooks wrap this reducer).
 *
 * Key invariants:
 *   - Only this reducer decides when phases, running status, or remaining time change.
 *   - BREAK_PRESS never increments completedSessions; only natural study completion does.
 *
 * Side effects:
 *   - None (pure reducer).
 *
 * Public API:
 *   - timerReducer plus helper exports for EngineState creation and constants.
 */

import type { TimerAction } from './types';
import {
  QUICK_BREAK_SECONDS,
  DEFAULT_POMODORO_SETTINGS,
  EngineState,
  createInitialState,
  ensureSeconds,
  sanitizeSettings,
  isBreakPhase,
} from './state';
import { applyPhase, applyTick } from './transitions';
import { hydrateState } from './hydrate';

export type { EngineState } from './state';
export {
  QUICK_BREAK_SECONDS,
  DEFAULT_POMODORO_SETTINGS,
  createInitialState,
  sanitizeSettings,
} from './state';

export const timerReducer = (state: EngineState = createInitialState(), action: TimerAction): EngineState => {
  switch (action.type) {
    case 'INIT':
      return hydrateState(state, action.payload as Partial<EngineState> | undefined);
    case 'START': {
      const resumeFromPause = ensureSeconds(action.payload?.resumeFromPause ?? 0);
      const durationOverride = action.payload?.duration;
      const stats = {
        ...state.stats,
        pausedSeconds: state.stats.pausedSeconds + resumeFromPause,
      };

      if (state.phase === 'idle') {
        if (state.mode === 'custom') {
          const duration = ensureSeconds(durationOverride ?? state.customDuration ?? state.remaining);
          if (duration <= 0) {
            return { ...state, stats };
          }
          return {
            ...state,
            phase: 'study',
            running: true,
            remaining: duration,
            customDuration: Math.max(duration, state.customDuration),
            stats,
          };
        }

        const settings = sanitizeSettings(state.settings);
        const studyDuration = ensureSeconds(durationOverride ?? settings.studyDuration);
        if (studyDuration <= 0) {
          return { ...state, stats, settings };
        }
        return {
          ...state,
          phase: 'study',
          running: true,
          remaining: studyDuration,
          settings,
          stats,
        };
      }

      return { ...state, running: state.remaining > 0, stats };
    }
    case 'PAUSE':
      if (!state.running) return state;
      return {
        ...state,
        running: false,
        stats: {
          ...state.stats,
          pauseCount: state.stats.pauseCount + 1,
        },
      };
    case 'RESET': {
      const base = createInitialState(action.payload?.mode ?? state.mode);
      return {
        ...base,
        settings: sanitizeSettings(state.settings),
      };
    }
    case 'TICK':
      return applyTick(state, action.payload?.seconds ?? 1);
    case 'SKIP':
      if (state.phase === 'idle') return state;
      if (state.mode === 'custom' && state.phase === 'study') {
        return applyPhase(state, 'short_break', {
          remaining: QUICK_BREAK_SECONDS,
          running: true,
          resumeRemaining: state.remaining,
        });
      }
      return applyPhase({ ...state, running: false, remaining: 0 }, state.phase === 'study' ? 'short_break' : 'study');
    case 'BREAK_PRESS': {
      if (state.phase === 'idle') return state;
      if (state.phase === 'study') {
        const resumeRemaining = state.remaining > 0 ? state.remaining : state.customDuration;
        if (resumeRemaining <= 0) return state;
        return applyPhase(state, 'short_break', {
          remaining: QUICK_BREAK_SECONDS,
          running: true,
          resumeRemaining,
        });
      }

      if (!isBreakPhase(state.phase)) {
        return state;
      }

      if (state.resumeRemaining != null && state.resumeRemaining > 0) {
        return applyPhase(state, 'study', {
          remaining: state.resumeRemaining,
          running: true,
          resumeRemaining: null,
        });
      }

      const settings = sanitizeSettings(state.settings);
      return applyPhase(state, 'study', { remaining: settings.studyDuration, running: true, resumeRemaining: null });
    }
    case 'SET_SETTINGS':
      return {
        ...state,
        settings: sanitizeSettings({ ...state.settings, ...action.payload }),
      };
    case 'FORCE_PHASE':
      return applyPhase(state, action.payload.phase, action.payload);
    case 'ADD_TIME': {
      const seconds = ensureSeconds(action.payload.seconds);
      if (seconds === 0) return state;
      const nextRemaining = Math.max(0, state.remaining + seconds);
      return {
        ...state,
        remaining: nextRemaining,
        stats: {
          ...state.stats,
          addedTime: state.stats.addedTime + Math.max(0, seconds),
        },
        customDuration:
          state.mode === 'custom' ? Math.max(state.customDuration, nextRemaining) : state.customDuration,
      };
    }
    default:
      return state;
  }
};