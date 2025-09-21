# Timer subsystem

This directory contains the refactored study timer stack. The intent is to keep
all session timing logic isolated from UI components and Supabase-specific
plumbing.

## Engine

- `engine/types.ts` defines the finite state machine primitives: timer state,
  events, settings, stats and exported control signatures.
- `engine/reducer.ts` implements the pure state machine. It owns phase
  transitions for custom and pomodoro modes, break handling, statistics and
  ADD_TIME semantics.
- `engine/useEngine.ts` wraps the reducer with a drift-safe tick loop and
  exposes React-friendly controls (`start`, `pause`, `reset`, `skip`, etc.) plus
  callbacks for phase/tick notifications.

## Persistence

- `persistence/activeSessionMirror.ts` adapts the engine state to Supabase. It
  hydrates existing `active_sessions` rows, mirrors state changes with throttled
  writes, keeps break/pause/add statistics in sync and finalizes sessions into
  `study_sessions`.

## Context integration

- `context/SessionEngineProvider.tsx` composes the engine, mirror and `useAuth`
  to provide a single source of truth to the UI. It exposes the timer state,
  controls, formatting helpers, topic selection, heartbeat handling and tracks
  the last finalized session for summaries.

Consumers (e.g. `Timer.tsx`, dashboard widgets) should rely on
`useSessionEngine()` instead of talking to Supabase or ticking timers directly.