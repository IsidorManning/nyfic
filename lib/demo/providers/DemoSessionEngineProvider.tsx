'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  SessionEngineContext,
} from '@/lib/timer/context/SessionEngineProvider';
import type { SessionEngineContextValue } from '@/lib/timer/context/hooks/useSessionControls';
import type { Mode, Phase, PomodoroSettings } from '@/lib/timer/engine/types';

const formatTime = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const DEFAULT_SETTINGS: PomodoroSettings = {
  studyDuration: 25 * 60,
  shortBreakDuration: 5 * 60,
  longBreakDuration: 15 * 60,
  cycles: 4,
};

const DEFAULT_CONTEXT_STATE = {
  mode: 'pomodoro' as Mode,
  phase: 'study' as Phase,
  running: false,
  remaining: DEFAULT_SETTINGS.studyDuration,
  completedSessions: 3,
  stats: {
    pauseCount: 2,
    pausedSeconds: 420,
    addedTime: 300,
  },
};

export const DemoSessionEngineProvider = ({ children }: PropsWithChildren) => {
  const [mode, setMode] = useState<Mode>(DEFAULT_CONTEXT_STATE.mode);
  const [phase, setPhase] = useState<Phase>(DEFAULT_CONTEXT_STATE.phase);
  const [running, setRunning] = useState<boolean>(DEFAULT_CONTEXT_STATE.running);
  const [remaining, setRemaining] = useState<number>(DEFAULT_CONTEXT_STATE.remaining);
  const [settings, setSettings] = useState<PomodoroSettings>(DEFAULT_SETTINGS);
  const [stats, setStats] = useState(DEFAULT_CONTEXT_STATE.stats);
  const [selectedTopic, setSelectedTopic] = useState<any>(null);
  const [lastFinalizedSession, setLastFinalizedSession] = useState(null);
  const [elapsedStudySeconds, setElapsedStudySeconds] = useState(5400);

  const phaseRef = useRef<Phase>(DEFAULT_CONTEXT_STATE.phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    if (!running) return undefined;
    const interval = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          const currentPhase = phaseRef.current;
          const nextPhase: Phase = currentPhase === 'study' ? 'short_break' : 'study';
          setPhase(nextPhase);
          phaseRef.current = nextPhase;
          setRunning(false);
          return nextPhase === 'study' ? settings.studyDuration : settings.shortBreakDuration;
        }
        return prev - 1;
      });
      setElapsedStudySeconds((prev) => (phaseRef.current === 'study' ? prev + 1 : prev));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running, settings.studyDuration, settings.shortBreakDuration]);

  const start = useCallback(() => {
    setRunning(true);
  }, []);

  const pause = useCallback(() => {
    setRunning(false);
    setStats((prev) => ({ ...prev, pauseCount: prev.pauseCount + 1 }));
  }, []);

  const skip = useCallback(() => {
    setPhase((prevPhase) => {
      const nextPhase: Phase = prevPhase === 'study' ? 'short_break' : 'study';
      setRemaining(nextPhase === 'study' ? settings.studyDuration : settings.shortBreakDuration);
      setRunning(false);
      return nextPhase;
    });
  }, [settings.shortBreakDuration, settings.studyDuration]);

  const breakPress = useCallback(() => {
    skip();
  }, [skip]);

  const addTime = useCallback((seconds: number) => {
    if (!seconds) return;
    setRemaining((prev) => Math.max(0, prev + seconds));
    setStats((prev) => ({ ...prev, addedTime: prev.addedTime + Math.max(0, seconds) }));
  }, []);

  const setSettingsPatch = useCallback((patch: Partial<PomodoroSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const forcePhase = useCallback(
    (nextPhase: Phase, options?: { remaining?: number; running?: boolean }) => {
      setPhase(nextPhase);
      phaseRef.current = nextPhase;
      if (typeof options?.remaining === 'number') {
        setRemaining(Math.max(0, options.remaining));
      }
      if (typeof options?.running === 'boolean') {
        setRunning(options.running);
      }
    },
    [],
  );

  const reset = useCallback(async () => {
    setMode(DEFAULT_CONTEXT_STATE.mode);
    setPhase(DEFAULT_CONTEXT_STATE.phase);
    phaseRef.current = DEFAULT_CONTEXT_STATE.phase;
    setRunning(false);
    setRemaining(DEFAULT_CONTEXT_STATE.remaining);
    setSettings(DEFAULT_SETTINGS);
    setStats(DEFAULT_CONTEXT_STATE.stats);
    setSelectedTopic(null);
    setLastFinalizedSession(null);
    return null;
  }, []);

  const startCustom = useCallback(async (duration: number) => {
    if (duration <= 0) return;
    setMode('custom');
    setRemaining(duration);
    setPhase('study');
    phaseRef.current = 'study';
    setRunning(true);
  }, []);

  const startPomodoro = useCallback(async (nextSettings: PomodoroSettings) => {
    setMode('pomodoro');
    setSettings(nextSettings);
    setPhase('study');
    phaseRef.current = 'study';
    setRemaining(nextSettings.studyDuration);
    setRunning(true);
  }, []);

  const selectTopic = useCallback((topic: any) => {
    setSelectedTopic(topic);
  }, []);

  const clearFinalizedSession = useCallback(() => {
    setLastFinalizedSession(null);
  }, []);

  const primeCustomSession = useCallback<SessionEngineContextValue['primeCustomSession']>(
    async (duration) => {
      if (duration <= 0) return;
      setMode('custom');
      setRemaining(duration);
      setPhase('study');
      phaseRef.current = 'study';
      setRunning(false);
    },
    [],
  );

  const engineValue = useMemo<SessionEngineContextValue>(
    () => ({
      state: {
        mode,
        phase,
        running,
        remaining,
        completedSessions: DEFAULT_CONTEXT_STATE.completedSessions,
        settings,
        stats,
      },
      isFinalizing: false,
      isCountingStudySeconds: running && phase === 'study',
      start,
      pause,
      skip,
      breakPress,
      addTime,
      setSettings: setSettingsPatch,
      setMode,
      forcePhase,
      reset,
      startCustom,
      startPomodoro,
      selectTopic,
      selectedTopic,
      activeSessionId: null,
      formatTime,
      lastFinalizedSession,
      clearFinalizedSession,
      elapsedStudySeconds,
      primeCustomSession,
    }),
    [
      mode,
      phase,
      running,
      remaining,
      settings,
      stats,
      start,
      pause,
      skip,
      breakPress,
      addTime,
      setSettingsPatch,
      forcePhase,
      reset,
      startCustom,
      startPomodoro,
      selectTopic,
      selectedTopic,
      lastFinalizedSession,
      clearFinalizedSession,
      elapsedStudySeconds,
      primeCustomSession,
    ],
  );

  return <SessionEngineContext.Provider value={engineValue}>{children}</SessionEngineContext.Provider>;
};

export default DemoSessionEngineProvider;
