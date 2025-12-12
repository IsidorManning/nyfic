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
import { SoundEffectsProvider } from '@/lib/timer/context/hooks/useSoundEffects';
import type { Mode, Phase, PomodoroSettings, TimerState } from '@/lib/timer/engine/types';
import { DemoDataProvider } from '@/lib/demo/DemoDataContext';
import type { TopicRecord } from '@/lib/hooks/useTopics';
import type { TopicMetricsMap } from '@/lib/hooks/topics/useTopicMetrics';
import type { DashboardDataPayload } from '@/lib/server/dashboard/loadDashboardData';
import type { DashboardInsights } from '@/lib/utils/fetching/dashboardInsights';
import type {
  PersistedSurfaceMap,
  QuickStartHydration,
  UserSettingsHydration,
} from '@/lib/types/dashboard';
import { normalizeOnboardingRow, type NormalizedOnboardingProgress, type UserOnboardingRow } from '@/lib/types/onboarding';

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

type ChartPoint = { date: string; hours: number };

const getTodayUtc = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

const createDailySeries = (days: number, seed: number, min = 0.6, amplitude = 1.2): ChartPoint[] => {
  const anchor = getTodayUtc();
  return Array.from({ length: days }).map((_, index) => {
    const date = new Date(anchor);
    date.setUTCDate(anchor.getUTCDate() - (days - 1 - index));
    const noise = Math.sin(seed + index * 0.47) * amplitude;
    const hours = Math.max(0.25, Number((min + noise).toFixed(2)));
    return { date: date.toISOString().split('T')[0] ?? '', hours };
  });
};

const createMonthlySeries = (months: number, seed: number, base = 2.5, amplitude = 4.0): ChartPoint[] => {
  const today = getTodayUtc();
  const anchor = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  return Array.from({ length: months }).map((_, index) => {
    const date = new Date(anchor);
    date.setUTCMonth(anchor.getUTCMonth() - (months - 1 - index));
    const noise = Math.cos(seed + index * 0.31) * amplitude;
    const hours = Math.max(1, Number((base + noise).toFixed(2)));
    const label = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
    return { date: label, hours };
  });
};

const buildTopicSeries = (seed: number) => ({
  week: createDailySeries(7, seed, 1, 0.8),
  month: createDailySeries(30, seed + 1.7, 1.2, 0.9),
  year: createMonthlySeries(12, seed + 3.9, 2.8, 3.2),
});

const DEMO_TOPICS: TopicRecord[] = [
  {
    id: 'demo-linear',
    topic_id: 'demo-linear',
    name: 'Linear Algebra',
    description: 'Vector spaces, matrices, and elegant proofs.',
    status: 'in_progress',
    emoji: '📐',
    accent_color: '#d946ef',
    total_study_time: 7_200,
    created_at: '2025-04-10T00:00:00Z',
  },
  {
    id: 'demo-neuro',
    topic_id: 'demo-neuro',
    name: 'Neural Networks',
    description: 'Training intuition and experiment logs.',
    status: 'in_progress',
    emoji: '🧠',
    accent_color: '#4ade80',
    total_study_time: 5_400,
    created_at: '2025-04-16T00:00:00Z',
  },
  {
    id: 'demo-chem',
    topic_id: 'demo-chem',
    name: 'Organic Chemistry',
    description: 'Mechanisms, synthesis, and lab prep.',
    status: 'reviewing',
    emoji: '⚗️',
    accent_color: '#38bdf8',
    total_study_time: 4_800,
    created_at: '2025-03-22T00:00:00Z',
  },
];

const DEMO_TOPIC_METRICS: TopicMetricsMap = {
  'demo-linear': {
    totalSeconds: 7_200,
    weekSeconds: 2_700,
    monthSeconds: 9_800,
    sessionCount: 26,
    weekSessionCount: 6,
    monthSessionCount: 18,
    streakDays: 5,
    lastSessionAt: '2025-05-20T15:00:00Z',
    goalProgress: 0.72,
  },
  'demo-neuro': {
    totalSeconds: 5_400,
    weekSeconds: 1_800,
    monthSeconds: 7_200,
    sessionCount: 19,
    weekSessionCount: 4,
    monthSessionCount: 12,
    streakDays: 3,
    lastSessionAt: '2025-05-19T11:00:00Z',
    goalProgress: 0.52,
  },
  'demo-chem': {
    totalSeconds: 4_800,
    weekSeconds: 1_200,
    monthSeconds: 5_600,
    sessionCount: 14,
    weekSessionCount: 3,
    monthSessionCount: 9,
    streakDays: 2,
    lastSessionAt: '2025-05-17T09:30:00Z',
    goalProgress: 0.38,
  },
};

const DEMO_TOPIC_SERIES = {
  'demo-linear': buildTopicSeries(0.9),
  'demo-neuro': buildTopicSeries(1.7),
  'demo-chem': buildTopicSeries(2.3),
  __all: {
    week: createDailySeries(7, 5.1, 1.2, 0.5),
    month: createDailySeries(30, 5.9, 1.3, 0.7),
    year: createMonthlySeries(12, 6.4, 3.2, 2.2),
  },
};

const hoursToSeconds = (hours: number) => Math.round(hours * 3600);

const convertSeriesToStudyData = (series: ChartPoint[]) =>
  series.map(({ date, hours }) => ({
    date,
    total_seconds: hoursToSeconds(hours),
  }));

const createWeeklyDistribution = (seed: number) =>
  Array.from({ length: 7 }).map((_, index) => {
    const hours = 1.2 + Math.sin(seed + index * 0.7) * 0.6;
    return {
      index,
      total_seconds: hoursToSeconds(Math.max(0.25, Number(hours.toFixed(2)))),
    };
  });

const createHourlyProductivitySeries = (seed: number) =>
  Array.from({ length: 24 }).map((_, hour) => {
    const base = Math.max(0, Math.sin(seed + hour / 3) + (hour >= 7 && hour <= 21 ? 0.4 : 0));
    const studyHours = Number((base * 0.5).toFixed(2));
    const effectiveHours = Number((studyHours * (0.7 + (hour % 4) * 0.06)).toFixed(2));
    return { hour, studyHours, effectiveHours };
  });

const createHourlyFocusSeries = (seed: number) =>
  Array.from({ length: 24 }).map((_, hour) => {
    const ratio = Math.max(0.45, Math.min(0.95, 0.65 + Math.sin(seed + hour / 4) * 0.18));
    return {
      hour,
      avgFocusRatio: Number(ratio.toFixed(2)),
      avgFocusHours: Number((ratio * 1.1).toFixed(2)),
    };
  });

const aggregateSeriesSeconds = (series: ChartPoint[]) =>
  series.reduce((total, point) => total + hoursToSeconds(point.hours), 0);

const DEMO_DAILY_SERIES = createDailySeries(30, 4.3, 0.9, 1.1);
const DEMO_MONTHLY_SERIES = createMonthlySeries(12, 3.1, 3.2, 2.6);

const DEMO_DASHBOARD_DATA: DashboardDataPayload = {
  totalStudyTime: aggregateSeriesSeconds(DEMO_DAILY_SERIES),
  totalSessions: 134,
  totalTopics: DEMO_TOPICS.length,
  studyData: convertSeriesToStudyData(DEMO_DAILY_SERIES),
  todayStudyTime: hoursToSeconds(2.5),
  currentStreak: 12,
  longestStreak: 24,
  streakHistory: [
    { start: '2025-04-10', end: '2025-04-25', length: 16 },
    { start: '2025-04-28', end: '2025-05-21', length: 24 },
  ],
  freezeSummary: { remaining: 2, usedThisMonth: 1 },
  plan: 'plus',
  quickStartSeed: {
    top_topic_id: 'demo-linear',
    top_topic_name: 'Linear Algebra',
    top_topic_seconds: DEMO_TOPIC_METRICS['demo-linear']?.totalSeconds ?? 0,
    last_topic_id: 'demo-neuro',
    last_topic_name: 'Neural Networks',
    last_total_seconds: DEMO_TOPIC_METRICS['demo-neuro']?.monthSeconds ?? 0,
    last_started_at: '2025-05-21T11:15:00Z',
  },
};

const DEMO_DASHBOARD_INSIGHTS: DashboardInsights = {
  studyStats: {
    daysFocused: 24,
    daysInMonth: 30,
    avgHours: 2.8,
    totalHours: Number((aggregateSeriesSeconds(DEMO_DAILY_SERIES) / 3600).toFixed(1)),
    bestDay: { date: '2025-05-19', seconds: hoursToSeconds(4.5) },
    bestWeek: { week: '2025-W20', seconds: hoursToSeconds(18.4) },
    bestStreak: 14,
    weekSeconds: hoursToSeconds(16.3),
    weekFocusAvg: 0.78,
    topTopicWeek: 'Neural Networks',
    topTopicAllTime: 'Linear Algebra',
    weekdayTotals: Array.from({ length: 7 }).map((_, idx) =>
      hoursToSeconds(1.6 + Math.sin(idx * 0.7) * 0.8),
    ),
    weekdayCounts: Array.from({ length: 7 }).map((_, idx) => 2 + (idx % 3)),
    hourlyTotals: Array.from({ length: 24 }).map((_, hour) =>
      hoursToSeconds(Math.max(0.2, Math.sin(hour / 3) + 0.5)),
    ),
    hourlyCounts: Array.from({ length: 24 }).map((_, hour) => (hour % 5) + 1),
    avgDailyHours: 2.6,
    avgSessionHours: 1.1,
    monthTopTopic: 'Linear Algebra',
    monthTotalSeconds: aggregateSeriesSeconds(DEMO_DAILY_SERIES),
    monthSessionCount: 32,
    monthActiveDays: 25,
    monthAvgSessionSeconds: hoursToSeconds(1.15),
    monthFocusQuality: 0.82,
    monthBestDay: { date: '2025-05-19', seconds: hoursToSeconds(4.5) },
  },
  monthlySeries: convertSeriesToStudyData(DEMO_MONTHLY_SERIES),
  weeklyDistribution: createWeeklyDistribution(1.4),
  hourlyProductivity: createHourlyProductivitySeries(0.9),
  hourlyFocus: createHourlyFocusSeries(0.3),
  efficiencyMetrics: {
    avgPausedMinutes: 6,
    avgPauseCount: 1.4,
    totalPausedMinutes: 48,
    avgBreakMinutes: 8,
    interruptedCount: 3,
    completedCount: 18,
  },
  addedTime: {
    pie: [
      { name: 'Focus Boost', value: 45 },
      { name: 'Schedule Shift', value: 30 },
      { name: 'Catch-up', value: 25 },
    ],
    histogram: Array.from({ length: 7 }).map((_, index) => ({
      day: index,
      minutes: Number((12 + Math.sin(index * 0.8) * 4).toFixed(1)),
    })),
    avgAddedMinutes: 14,
    avgAddedMinutesWhenAdded: 22,
  },
  topicDistribution: DEMO_TOPICS.map((topic) => ({
    name: topic.name,
    studyTime: topic.total_study_time,
    sessions: DEMO_TOPIC_METRICS[topic.topic_id]?.sessionCount ?? 0,
  })),
  goalsSummary: {
    total: 5,
    active: 3,
    completed: 1,
    archived: 1,
  },
  aiUsage: {
    message_count: 18,
    conversation_count: 4,
    flashcard_count: 22,
    insight_count: 3,
    last_insight_at: '2025-05-20T15:45:00Z',
  },
};

const DEMO_USER_SETTINGS: UserSettingsHydration = {
  user_id: 'demo-user',
  badges: ['focus-milestone', 'streak-10'],
  quick_start_autostart: true,
  calendar_mode_preference: 'month',
};

const DEMO_QUICK_START: QuickStartHydration = {
  autoStart: true,
  presets: [
    {
      id: 'preset-linear',
      user_id: 'demo-user',
      label: 'Linear Review',
      topic_id: 'demo-linear',
      mode: 'pomodoro',
      duration_minutes: 50,
      notes: 'Target theorem proofs',
      is_favorite: true,
      favorite_rank: 1,
      is_primary_quick_start: true,
      source: 'manual',
      metadata: null,
      created_at: '2025-05-01T00:00:00Z',
      updated_at: '2025-05-15T00:00:00Z',
    },
    {
      id: 'preset-neuro',
      user_id: 'demo-user',
      label: 'Model Experiments',
      topic_id: 'demo-neuro',
      mode: 'deep_work',
      duration_minutes: 40,
      notes: 'Analyze training logs',
      is_favorite: false,
      favorite_rank: 2,
      is_primary_quick_start: false,
      source: 'session',
      metadata: null,
      created_at: '2025-05-02T00:00:00Z',
      updated_at: '2025-05-10T00:00:00Z',
    },
  ],
};

const DEMO_ONBOARDING_RAW: UserOnboardingRow = {
  user_id: 'demo-user',
  feedback_answer_option: 'love_it',
  feedback_other_text: '',
  feedback_remind_count: 0,
  feedback_answered_at: '2025-04-05T12:00:00Z',
  feedback_last_prompted_at: '2025-04-05T10:00:00Z',
  first_topic_at: '2025-04-06T09:00:00Z',
  first_session_at: '2025-04-06T10:30:00Z',
  first_stats_view_at: '2025-04-08T08:00:00Z',
  completed_at: '2025-04-08T08:05:00Z',
  created_at: '2025-04-01T12:00:00Z',
  updated_at: '2025-04-08T08:05:00Z',
};

const DEMO_ONBOARDING: NormalizedOnboardingProgress = normalizeOnboardingRow(DEMO_ONBOARDING_RAW);

const DEMO_DEMO_DATA = {
  topics: DEMO_TOPICS,
  topicMetrics: DEMO_TOPIC_METRICS,
  topicStudySeries: DEMO_TOPIC_SERIES,
  topicStudyDefaultRange: 'month' as const,
  dashboardData: DEMO_DASHBOARD_DATA,
  dashboardInsights: DEMO_DASHBOARD_INSIGHTS,
  dashboardUserSettings: DEMO_USER_SETTINGS,
  dashboardCustomizations: {} as PersistedSurfaceMap,
  dashboardQuickStart: DEMO_QUICK_START,
  dashboardOnboarding: DEMO_ONBOARDING,
  dashboardCommunitySeconds: 128_400,
  features: {
    timer: { allowFullscreen: false, clampHeight: true },
    topics: { allowCreation: false },
    dashboard: { showQuickStartCard: false, allowCustomization: false },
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
  const [timerSoundVolume, setTimerSoundVolumeState] = useState(0.7);
  const [timerSoundMuted, setTimerSoundMutedState] = useState(false);
  const [timerSoundPack, setTimerSoundPackState] = useState('default');
  const [timerSoundOverrides, setTimerSoundOverridesState] = useState<Record<string, string>>({});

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
  const setTimerSoundVolume = useCallback<TimerPreferencesContextValue['setTimerSoundVolume']>(
    (volume) => {
      const clamped = Math.min(Math.max(volume, 0), 1);
      setTimerSoundVolumeState(clamped);
    },
    [],
  );

  const setTimerSoundMuted = useCallback<TimerPreferencesContextValue['setTimerSoundMuted']>(
    (muted) => {
      setTimerSoundMutedState(Boolean(muted));
    },
    [],
  );

  const setTimerSoundPack = useCallback<TimerPreferencesContextValue['setTimerSoundPack']>(
    (pack) => {
      setTimerSoundPackState(pack?.trim?.() || 'default');
    },
    [],
  );

  const setTimerSoundOverrides = useCallback<TimerPreferencesContextValue['setTimerSoundOverrides']>(
    (overrides) => {
      setTimerSoundOverridesState(overrides ?? {});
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
    setTimerSoundVolumeState(0.7);
    setTimerSoundMutedState(false);
    setTimerSoundPackState('default');
    setTimerSoundOverridesState({});
  }, [
    setTimerBackground,
    setTimerFontColor,
    setTimerBgColor,
    setTimerBgOpacity,
    setTimerBgRadius,
    setTimerBgEnabled,
  ]);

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
    timerSoundVolume,
    setTimerSoundVolume,
    timerSoundMuted,
    setTimerSoundMuted,
    timerSoundPack,
    setTimerSoundPack,
    timerSoundOverrides,
    setTimerSoundOverrides,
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
    timerSoundVolume,
    setTimerSoundVolume,
    timerSoundMuted,
    setTimerSoundMuted,
    timerSoundPack,
    setTimerSoundPack,
    timerSoundOverrides,
    setTimerSoundOverrides,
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
    <DemoDataProvider value={DEMO_DEMO_DATA}>
      <AuthContext.Provider value={authValue}>
        <NotificationContext.Provider value={notificationComponent}>
          <SessionEngineContext.Provider value={engineValue}>
            <TimerPreferencesContext.Provider value={timerPreferencesValue}>
              <SoundEffectsProvider>{children}</SoundEffectsProvider>
            </TimerPreferencesContext.Provider>
          </SessionEngineContext.Provider>
        </NotificationContext.Provider>
      </AuthContext.Provider>
    </DemoDataProvider>
  );
};

export default HowItWorksDemoProviders;
