'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Notification from '@/components/Notification';
import { AuthContext, type AuthContextValue } from '@/lib/AuthContext';
import { NotificationContext } from '@/lib/TimerContext';
import {
  SessionEngineContext,
} from '@/lib/timer/context/SessionEngineProvider';
import type { SessionEngineContextValue } from '@/lib/timer/context/hooks/useSessionControls';
import {
  TimerPreferencesContext,
  type TimerPreferencesContextValue,
} from '@/lib/timer/context/hooks/useTimerPreferences';
import type { Mode, Phase, PomodoroSettings, TimerState } from '@/lib/timer/engine/types';

type HowItWorksDemoProvidersProps = {
  children: ReactNode;
};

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

const DEFAULT_STATE: TimerState = {
  mode: 'pomodoro',
  phase: 'study',
  running: false,
  remaining: DEFAULT_SETTINGS.studyDuration,
  completedSessions: 3,
  settings: DEFAULT_SETTINGS,
  stats: {
    pauseCount: 2,
    pausedSeconds: 420,
    addedTime: 300,
  },
};

export const HowItWorksDemoProviders: React.FC<HowItWorksDemoProvidersProps> = ({ children }) => {
  const [mode, setModeState] = useState<Mode>(DEFAULT_STATE.mode);
  const [phase, setPhaseState] = useState<Phase>(DEFAULT_STATE.phase);
  const [running, setRunning] = useState<boolean>(DEFAULT_STATE.running);
  const [remaining, setRemaining] = useState<number>(DEFAULT_STATE.remaining);
  const [settings, setSettingsState] = useState<PomodoroSettings>(DEFAULT_SETTINGS);
  const [stats, setStats] = useState(DEFAULT_STATE.stats);
  const [selectedTopic, setSelectedTopic] = useState<any>(null);
  const [lastFinalizedSession, setLastFinalizedSession] = useState(null);
  const [elapsedStudySeconds, setElapsedStudySeconds] = useState(5400);

  const phaseRef = useRef<Phase>(DEFAULT_STATE.phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          const currentPhase = phaseRef.current;
          const nextPhase: Phase = currentPhase === 'study' ? 'short_break' : 'study';
          setPhaseState(nextPhase);
          phaseRef.current = nextPhase;
          setRunning(false);
          return nextPhase === 'study' ? settings.studyDuration : settings.shortBreakDuration;
        }
        return prev - 1;
      });
      setElapsedStudySeconds((prev) =>
        phaseRef.current === 'study' ? prev + 1 : prev,
      );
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
    setPhaseState((prevPhase) => {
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

  const setSettings = useCallback((patch: Partial<PomodoroSettings>) => {
    setSettingsState((prev) => ({ ...prev, ...patch }));
  }, []);

  const setMode = useCallback((nextMode: Mode) => {
    setModeState(nextMode);
  }, []);

  const forcePhase = useCallback(
    (nextPhase: Phase, options?: { remaining?: number; running?: boolean }) => {
      setPhaseState(nextPhase);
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
    setModeState(DEFAULT_STATE.mode);
    setPhaseState(DEFAULT_STATE.phase);
    phaseRef.current = DEFAULT_STATE.phase;
    setRunning(false);
    setRemaining(DEFAULT_STATE.remaining);
    setSettingsState(DEFAULT_SETTINGS);
    setStats(DEFAULT_STATE.stats);
    setSelectedTopic(null);
    setLastFinalizedSession(null);
    return null;
  }, []);

  const startCustom = useCallback(async (duration: number) => {
    if (duration <= 0) return;
    setModeState('custom');
    setRemaining(duration);
    setPhaseState('study');
    phaseRef.current = 'study';
    setRunning(true);
  }, []);

  const startPomodoro = useCallback(async (nextSettings: PomodoroSettings) => {
    setModeState('pomodoro');
    setSettingsState(nextSettings);
    setPhaseState('study');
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
      setModeState('custom');
      setRemaining(duration);
      setPhaseState('study');
      phaseRef.current = 'study';
      // IMPORTANT: primed, not running
      setRunning(false);
    },
    [],
  );

  const engineValue = useMemo<SessionEngineContextValue>(() => ({
    state: {
      mode,
      phase,
      running,
      remaining,
      completedSessions: DEFAULT_STATE.completedSessions,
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
    setSettings,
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
  }), [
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
    setSettings,
    setMode,
    forcePhase,
    reset,
    startCustom,
    startPomodoro,
    selectedTopic,
    selectTopic,
    lastFinalizedSession,
    clearFinalizedSession,
    elapsedStudySeconds,
    primeCustomSession,
  ]);

  const [timerBackground, setTimerBackgroundState] = useState<TimerPreferencesContextValue['timerBackground']>(null);
  const [timerFontColor, setTimerFontColorState] = useState('#FFFFFF');
  const [timerBgColor, setTimerBgColorState] = useState('');
  const [timerBgOpacity, setTimerBgOpacityState] = useState(1);
  const [timerBgRadius, setTimerBgRadiusState] = useState(0);
  const [timerBgEnabled, setTimerBgEnabledState] = useState(true);

  const setTimerBackground = useCallback<TimerPreferencesContextValue['setTimerBackground']>(
    (background) => {
      setTimerBackgroundState(background);
    },
    [],
  );

  const setTimerFontColor = useCallback<TimerPreferencesContextValue['setTimerFontColor']>(
    (color) => {
      setTimerFontColorState(color);
    },
    [],
  );

  const setTimerBgColor = useCallback<TimerPreferencesContextValue['setTimerBgColor']>(
    (color) => {
      setTimerBgColorState(color);
    },
    [],
  );

  const setTimerBgOpacity = useCallback<TimerPreferencesContextValue['setTimerBgOpacity']>(
    (opacity) => {
      setTimerBgOpacityState(opacity);
    },
    [],
  );

  const setTimerBgRadius = useCallback<TimerPreferencesContextValue['setTimerBgRadius']>(
    (radius) => {
      setTimerBgRadiusState(radius);
    },
    [],
  );

  const setTimerBgEnabled = useCallback<TimerPreferencesContextValue['setTimerBgEnabled']>(
    (enabled) => {
      setTimerBgEnabledState(enabled);
    },
    [],
  );

  const resetTimerCustomization = useCallback(async () => {
    setTimerBackground(null);
    setTimerFontColor('#FFFFFF');
    setTimerBgColor('');
    setTimerBgOpacity(1);
    setTimerBgRadius(0);
    setTimerBgEnabled(true);
  }, [setTimerBackground, setTimerFontColor, setTimerBgColor, setTimerBgOpacity, setTimerBgRadius, setTimerBgEnabled]);

  const timerPreferencesValue = useMemo<TimerPreferencesContextValue>(() => ({
    timerBackground,
    setTimerBackground,
    timerFontColor,
    setTimerFontColor,
    timerBgColor,
    setTimerBgColor,
    timerBgOpacity,
    setTimerBgOpacity,
    timerBgRadius,
    setTimerBgRadius,
    timerBgEnabled,
    setTimerBgEnabled,
    resetTimerCustomization,
  }), [
    timerBackground,
    timerFontColor,
    timerBgColor,
    timerBgOpacity,
    timerBgRadius,
    timerBgEnabled,
    setTimerBackground,
    setTimerFontColor,
    setTimerBgColor,
    setTimerBgOpacity,
    setTimerBgRadius,
    setTimerBgEnabled,
    resetTimerCustomization,
  ]);

  const authValue = useMemo<AuthContextValue>(() => ({
    user: null,
    session: null,
    loading: false,
    signUp: async () => ({ data: null, error: null }),
    signIn: async () => ({ data: null, error: null }),
    signOut: async () => { },
  }), []);

  const notificationComponent = useMemo(() => Notification, []);

  return (
    <AuthContext.Provider value={authValue}>
      <NotificationContext.Provider value={notificationComponent}>
        <SessionEngineContext.Provider value={engineValue}>
          <TimerPreferencesContext.Provider value={timerPreferencesValue}>
            {children}
          </TimerPreferencesContext.Provider>
        </SessionEngineContext.Provider>
      </NotificationContext.Provider>
    </AuthContext.Provider>
  );
};

export default HowItWorksDemoProviders;
