import { describe, expect, it } from 'vitest';
import { timerReducer, createInitialState, EngineState, QUICK_BREAK_SECONDS } from '../reducer';
import type { TimerAction } from '../types';
import { hydrateState } from '../hydrate';

const reduce = (s: EngineState, a: TimerAction) => timerReducer(s, a);

describe('timerReducer - custom mode', () => {
  it('starts a custom study session from idle', () => {
    const initial = createInitialState('custom');
    const started = reduce(initial, { type: 'START', payload: { duration: 3600 } });
    expect(started.phase).toBe('study');
    expect(started.running).toBe(true);
    expect(started.remaining).toBe(3600);
    expect(started.customDuration).toBe(3600);
  });

  it('handles quick breaks and resumes original remaining time', () => {
    let state = createInitialState('custom');
    state = reduce(state, { type: 'START', payload: { duration: 600 } });

    state = reduce(state, { type: 'BREAK_PRESS' });
    expect(state.phase).toBe('short_break');
    expect(state.running).toBe(true);
    expect(state.remaining).toBe(QUICK_BREAK_SECONDS);
    expect(state.resumeRemaining).toBe(600);

    state = { ...state, remaining: 1 };
    state = reduce(state, { type: 'TICK', payload: { seconds: 1 } });
    expect(state.phase).toBe('study');
    expect(state.running).toBe(true);
    expect(state.remaining).toBe(600);

    state = reduce(state, { type: 'BREAK_PRESS' });
    expect(state.phase).toBe('short_break');
    state = reduce(state, { type: 'BREAK_PRESS' });
    expect(state.phase).toBe('study');
    expect(state.remaining).toBe(600);
  });
});

describe('timerReducer - pomodoro mode', () => {
  it('cycles through study and breaks based on settings', () => {
    let state = createInitialState('pomodoro');
    state = reduce(state, {
      type: 'SET_SETTINGS',
      payload: { studyDuration: 2, shortBreakDuration: 1, longBreakDuration: 3, cycles: 2 },
    });
    state = reduce(state, { type: 'START' });
    expect(state.phase).toBe('study');
    expect(state.remaining).toBe(2);

    state = reduce(state, { type: 'TICK', payload: { seconds: 2 } });
    expect(state.phase).toBe('short_break');
    expect(state.completedSessions).toBe(1);

    state = reduce(state, { type: 'TICK', payload: { seconds: 1 } });
    expect(state.phase).toBe('study');

    state = reduce(state, { type: 'TICK', payload: { seconds: 2 } });
    expect(state.phase).toBe('long_break');
    expect(state.completedSessions).toBe(2);
  });

  it('supports quick breaks mid-study without incrementing completedSessions', () => {
    let state = createInitialState('pomodoro');
    state = reduce(state, {
      type: 'SET_SETTINGS',
      payload: { studyDuration: 1500, shortBreakDuration: 300, longBreakDuration: 600, cycles: 4 },
    });
    state = reduce(state, { type: 'START' });

    state = reduce(state, { type: 'BREAK_PRESS' });
    expect(state.phase).toBe('short_break');
    expect(state.resumeRemaining).toBe(1500);
    expect(state.completedSessions).toBe(0);
    expect(state.remaining).toBe(QUICK_BREAK_SECONDS);

    state = { ...state, remaining: 1 };
    state = reduce(state, { type: 'TICK', payload: { seconds: 1 } });
    expect(state.phase).toBe('study');
    expect(state.remaining).toBe(1500);
    expect(state.completedSessions).toBe(0);
  });

  it('skips scheduled breaks when breakPress is triggered during a pomodoro break', () => {
    let state = createInitialState('pomodoro');
    state = reduce(state, {
      type: 'SET_SETTINGS',
      payload: { studyDuration: 4, shortBreakDuration: 2, longBreakDuration: 6, cycles: 4 },
    });
    state = reduce(state, { type: 'START' });
    state = reduce(state, { type: 'TICK', payload: { seconds: 4 } });
    expect(state.phase).toBe('short_break');
    expect(state.completedSessions).toBe(1);
    expect(state.resumeRemaining).toBeNull();

    state = reduce(state, { type: 'BREAK_PRESS' });
    expect(state.phase).toBe('study');
    expect(state.remaining).toBe(4);
    expect(state.completedSessions).toBe(1);
  });
});

describe('timerReducer - quick break tick handling', () => {
  it('does not over-consume seconds when a quick break completes on a tick boundary', () => {
    let state = createInitialState('custom');
    state = reduce(state, { type: 'START', payload: { duration: 500 } });
    state = reduce(state, { type: 'BREAK_PRESS' });

    state = { ...state, remaining: 1 };
    state = reduce(state, { type: 'TICK', payload: { seconds: 1 } });
    expect(state.phase).toBe('study');
    expect(state.remaining).toBe(500);
  });
});

describe('timerReducer - stats', () => {
  it('tracks added time and pause counts', () => {
    let state = createInitialState('custom');
    state = reduce(state, { type: 'START', payload: { duration: 60 } });
    state = reduce(state, { type: 'PAUSE' });
    expect(state.stats.pauseCount).toBe(1);

    state = reduce(state, { type: 'START', payload: { resumeFromPause: 5 } });
    expect(state.stats.pausedSeconds).toBe(5);

    state = reduce(state, { type: 'ADD_TIME', payload: { seconds: 120 } });
    expect(state.remaining).toBe(180);
    expect(state.stats.addedTime).toBe(120);
  });
});


// Hydration/INIT invariants
describe('hydrate/INIT invariants', () => {
  it('clamps negatives and does not auto-start when remaining=0', () => {
    const s0 = createInitialState('pomodoro');
    const s1 = hydrateState(s0, {
      remaining: -10,
      stats: { pauseCount: -1, pausedSeconds: -5, addedTime: -2 } as any,
      completedSessions: -3 as any,
    } as any);
    expect(s1.remaining).toBe(0);
    expect(s1.stats.pauseCount).toBe(0);
    expect(s1.stats.pausedSeconds).toBe(0);
    expect(s1.stats.addedTime).toBe(0);
    expect(s1.completedSessions).toBe(0);
    expect(s1.running).toBe(false);
  });
});

// Zero-duration breaks cascade
describe('zero-duration break settings', () => {
  it('shortBreakDuration=0 immediately advances to study', () => {
    let s = createInitialState('pomodoro');
    s = reduce(s, { type: 'SET_SETTINGS', payload: { studyDuration: 2, shortBreakDuration: 0, longBreakDuration: 5, cycles: 4 } });
    s = reduce(s, { type: 'START' });
    s = reduce(s, { type: 'TICK', payload: { seconds: 2 } });
    // scheduled short break of 0 should roll into study
    expect(s.phase).toBe('study');
  });

  it('longBreakDuration=0 with cycles=1 stops after first study (returns to idle)', () => {
    let s = createInitialState('pomodoro');
    s = reduce(s, { type: 'SET_SETTINGS', payload: { studyDuration: 1, shortBreakDuration: 0, longBreakDuration: 0, cycles: 1 } });
    s = reduce(s, { type: 'START' });
    s = reduce(s, { type: 'TICK', payload: { seconds: 1 } });
    // long break is 0; with termination rule we go to idle, not another study
    expect(s.phase).toBe('idle');
    expect(s.running).toBe(false);
    expect(s.completedSessions).toBe(1);
  });
});

// cycles=1 long-break every time
describe('cycles=1 behavior', () => {
  it('every study completion triggers long break', () => {
    let s = createInitialState('pomodoro');
    s = reduce(s, { type: 'SET_SETTINGS', payload: { studyDuration: 1, shortBreakDuration: 2, longBreakDuration: 3, cycles: 1 } });
    s = reduce(s, { type: 'START' });
    s = reduce(s, { type: 'TICK', payload: { seconds: 1 } });
    expect(s.phase).toBe('long_break');
  });
});

// BREAK_PRESS on break types
describe('breakPress on break variants', () => {
  it('BREAK_PRESS during scheduled pomodoro break goes to full study block', () => {
    let s = createInitialState('pomodoro');
    s = reduce(s, { type: 'SET_SETTINGS', payload: { studyDuration: 4, shortBreakDuration: 2, longBreakDuration: 6, cycles: 4 } });
    s = reduce(s, { type: 'START' });
    s = reduce(s, { type: 'TICK', payload: { seconds: 4 } }); // to scheduled short break
    expect(s.resumeRemaining).toBeNull();
    s = reduce(s, { type: 'BREAK_PRESS' }); // skip scheduled break
    expect(s.phase).toBe('study');
    expect(s.remaining).toBe(4); // full study duration
  });

  it('BREAK_PRESS during quick break (custom) resumes remainder', () => {
    let s = createInitialState('custom');
    s = reduce(s, { type: 'START', payload: { duration: 300 } });
    s = reduce(s, { type: 'BREAK_PRESS' }); // quick break, resumeRemaining = 300
    s = reduce(s, { type: 'BREAK_PRESS' }); // back to study with remainder
    expect(s.phase).toBe('study');
    expect(s.remaining).toBe(300);
  });
});

// SKIP semantics
describe('SKIP behavior', () => {
  it('custom: SKIP from study enters quick break; SKIP from break returns to study', () => {
    let s = createInitialState('custom');
    s = reduce(s, { type: 'START', payload: { duration: 200 } });
    s = reduce(s, { type: 'SKIP' });
    expect(s.phase).toBe('short_break');
    expect(s.resumeRemaining).toBe(200);
    s = reduce(s, { type: 'SKIP' });
    expect(s.phase).toBe('study');
  });

  it('pomodoro: SKIP toggles study/break without changing completedSessions', () => {
    let s = createInitialState('pomodoro');
    s = reduce(s, { type: 'SET_SETTINGS', payload: { studyDuration: 100, shortBreakDuration: 50, longBreakDuration: 60, cycles: 4 } });
    s = reduce(s, { type: 'START' });
    const before = s.completedSessions;
    s = reduce(s, { type: 'SKIP' });
    expect(s.phase !== 'study').toBe(true);
    expect(s.completedSessions).toBe(before);
  });
});

// RESET preserves settings & mode
describe('RESET keeps settings, clears counters', () => {
  it('reset retains settings and mode but clears running/counters', () => {
    let s = createInitialState('pomodoro');
    s = reduce(s, { type: 'SET_SETTINGS', payload: { studyDuration: 10, shortBreakDuration: 3, longBreakDuration: 8, cycles: 2 } });
    s = reduce(s, { type: 'START' });
    s = reduce(s, { type: 'PAUSE' });
    s = reduce(s, { type: 'RESET', payload: { mode: 'pomodoro' } });
    expect(s.mode).toBe('pomodoro');
    expect(s.settings.studyDuration).toBe(10);
    expect(s.running).toBe(false);
    expect(s.stats.pauseCount).toBe(0);
  });
});

// ADD_TIME negative/zero is no-op
describe('ADD_TIME clamps', () => {
  it('does not reduce remaining when seconds <= 0', () => {
    let s = createInitialState('custom');
    s = reduce(s, { type: 'START', payload: { duration: 100 } });
    s = reduce(s, { type: 'ADD_TIME', payload: { seconds: -50 as any } });
    expect(s.remaining).toBe(100);
    s = reduce(s, { type: 'ADD_TIME', payload: { seconds: 0 } });
    expect(s.remaining).toBe(100);
  });
});

// START with zero duration
describe('START with zero duration is a no-op', () => {
  it('pomodoro with studyDuration=0 remains not running', () => {
    let s = createInitialState('pomodoro');
    s = reduce(s, { type: 'SET_SETTINGS', payload: { studyDuration: 0, shortBreakDuration: 5, longBreakDuration: 10, cycles: 4 } });
    s = reduce(s, { type: 'START' });
    expect(s.phase).toBe('idle'); // reducer keeps idle when cannot start
    expect(s.running).toBe(false);
  });
});

// Multi-phase tick overrun
describe('applyTick multi-phase overrun', () => {
  it('large tick consumes remainder and rolls correctly', () => {
    let s = createInitialState('pomodoro');
    s = reduce(s, { type: 'SET_SETTINGS', payload: { studyDuration: 2, shortBreakDuration: 2, longBreakDuration: 2, cycles: 2 } });
    s = reduce(s, { type: 'START' }); // study 2s
    s = reduce(s, { type: 'TICK', payload: { seconds: 3 } }); // cross into short_break with 1s into it
    expect(s.phase).toBe('short_break');
    expect(s.remaining).toBe(1);
  });
});

// Test to prevent regressions
it('pomodoro stops after configured cycles (end after long break)', () => {
  let s = createInitialState('pomodoro');
  s = timerReducer(s, { type: 'SET_SETTINGS', payload: { studyDuration: 1, shortBreakDuration: 1, longBreakDuration: 1, cycles: 2 } });
  s = timerReducer(s, { type: 'START' });                              // study(1)
  s = timerReducer(s, { type: 'TICK', payload: { seconds: 1 } });       // -> short_break(1), completed=1
  s = timerReducer(s, { type: 'TICK', payload: { seconds: 1 } });       // -> study(1)
  s = timerReducer(s, { type: 'TICK', payload: { seconds: 1 } });       // -> long_break(1), completed=2
  s = timerReducer(s, { type: 'TICK', payload: { seconds: 1 } });       // ✅ -> idle (stop)
  expect(s.phase).toBe('idle');
  expect(s.running).toBe(false);
});
