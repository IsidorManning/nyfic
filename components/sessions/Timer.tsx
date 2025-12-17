/**
 * Module: components/sessions/Timer.tsx
 *
 * Purpose:
 *   - Render the study timer experience and route UI interactions to the session engine.
 *
 * Responsibilities:
 *   - Display timer state, notes, todos, and configuration controls.
 *   - Call context-provided actions (start, pause, breakPress, etc.) without inferring transitions.
 *   - Manage local UI state for menus, editing, and layout.
 *
 * Out of scope:
 *   - Computing timer transitions or persistence side effects.
 *
 * Key invariants:
 *   - Never mutate timer values directly; defer to context actions.
 *   - breakPress is the sole handler for the moon/quick break button.
 *
 * Side effects:
 *   - Limited to UI state (e.g., toggling panels) and callback invocation.
 *
 * Public API:
 *   - Timer React component consumed by the Sessions page.
 */

'use client';
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  IconPlayerPlayFilled,
  IconPlayerPauseFilled,
  IconX,
  IconClock,
  IconArrowRight,
  IconArrowsMaximize,
  IconChevronRight
} from '@tabler/icons-react';
import { CustomButton, OverlayPage, PinkHolo, CustomSoundSlider } from '@/components/ui';
import { useTimerPreferences } from '@/lib/timer/context/hooks/useTimerPreferences';
import { useAuth } from '@/lib/AuthContext';
import { useTopics, type TopicRecord } from '@/lib/hooks/useTopics';
import PomodoroSettings from '@/components/sessions/PomodoroSettings';
import SessionSummary, { type SessionRestartIntent } from '@/components/sessions/SessionSummary';
import AnimatedTimerText from '@/components/sessions/AnimatedTimerText';
import QuickAddButtons from '@/components/sessions/QuickAddButtons';
import TopicPanel from '@/components/sessions/TopicPanel';
import TimePresetManager from '@/components/sessions/TimePresetManager';
import CustomTooltip from '@/components/CustomTooltip';
import { useNotificationComponent } from '@/lib/TimerContext';
import SessionNotesSidebar from '@/components/sessions/SessionNotesSidebar';
import SessionTodoSidebar from '@/components/sessions/SessionTodoSidebar';
import TimerBackground from '@/components/sessions/TimerBackground';
import TimerCustomizationSidebar from '@/components/sessions/TimerCustomizationSidebar';
import { useSessionEngine } from '@/lib/timer/context/SessionEngineProvider';
import SessionsSidebar, { type SessionsSidebarInteractionGuards } from '@/components/sessions/SessionsSidebar';
import { useCustomizationMode, useCustomizationWidgetValue, useCustomizableBlock } from '@/lib/CustomizationModeContext';
import { useSessionTimePresets } from '@/lib/timer/context/hooks/useSessionTimePresets';
import { useTopicSortPreference } from '@/lib/timer/context/hooks/useTopicSortPreference';
import { extractTopicEmoji, resolveTopicAccentColor } from '@/lib/topics/presentation';
import type { SessionTopic } from '@/lib/timer/persistence/types';
import {
  TIMER_WIDGET_DEFAULTS,
  TIMER_WIDGET_IDS,
  type TimerContainerConfig,
  type TimerTextConfig,
  type TimerBackgroundConfig,
  type TimerSoundConfig,
  TIMER_BLOCK_IDS,
  TIMER_BLOCK_DEFAULTS,
  normalizeContainerOpacity,
} from '@/components/customization/timer/timerConfig';
import { useSoundEffects } from '@/lib/timer/context/hooks/useSoundEffects';

const normalizeNumber = (value: number | null | undefined, fallback: number) => {
  const next = Number(value ?? NaN);
  return Number.isFinite(next) ? next : fallback;
};

type EmojiCarrier = { emoji?: string | null };

const SIDEBAR_OVERLAY_COOLDOWN_MS = 1000;

type TimerContainerBlockLayout = {
  marginTop: number;
  marginBottom: number;
  padding: number;
  verticalOffset: number;
  alignment?: 'left' | 'center' | 'right';
};

type TimerHeaderBlockConfig = {
  gapToTimer: number;
  visible?: boolean;
  color?: string;
  fontSize?: number;
  fontWeight?: number | string;
  customLabel?: string;
  showTopic?: boolean;
  showPomodoroCTA?: boolean;
};

interface TimerProps {
  initialDuration?: number | undefined;
  initialTopic?: any;
  autostart?: boolean;
  sessionIntentKey?: number;
  sessionNotes: string;
  onNotesSave: (notes: string) => Promise<void> | void;
  sessionTodos: any[];
  onTodosChange: (todos: any[]) => Promise<void> | void;
  enableCustomization?: boolean;
  enableSidebars?: boolean;
  enablePomodoro?: boolean;
  sidebarOptions?: {
    navbarAware?: boolean;
    showCustomizationEntry?: boolean;
    interactionGuards?: SessionsSidebarInteractionGuards;
  };
  layoutOptions?: {
    clampHeight?: boolean;
    allowFullscreen?: boolean;
  };
}

const Timer: React.FC<TimerProps> = ({
  initialDuration,
  initialTopic,
  sessionNotes,
  onNotesSave,
  sessionTodos,
  onTodosChange,
  autostart = false,
  sessionIntentKey = 0,
  enableCustomization = true,
  enableSidebars = true,
  enablePomodoro = true,
  sidebarOptions,
  layoutOptions,
}) => {
  const { user } = useAuth() as any;
  const NotificationComponent = useNotificationComponent();
  const {
    isEditing: isCustomizationMode,
    activeSurfaceId,
    selectedWidgetId,
    selectWidget,
    registerWidget,
    unregisterWidget,
  } = useCustomizationMode();

  const {
    state,
    start,
    pause,
    addTime,
    reset,
    startCustom,
    primeCustomSession,
    startPomodoro,
    breakPress,
    selectTopic,
    selectedTopic,
    activeSessionId,
    formatTime,
    lastFinalizedSession,
    clearFinalizedSession,
    isFinalizing,
    elapsedStudySeconds,
  } = useSessionEngine();

  const {
    timerBackground,
    timerFontColor,
    timerBgColor,
    timerBgOpacity,
  } = useTimerPreferences();
  const {
    playEffect,
    volume: soundVolume,
    setVolume: setSoundVolume,
    muted: soundMuted,
    setMuted: setSoundMuted,
  } = useSoundEffects();

  const [isEditing, setIsEditing] = useState(false);
  const editFormRef = useRef<HTMLFormElement | null>(null);
  const playButtonRef = useRef<HTMLButtonElement | null>(null);
  const [inputTime, setInputTime] = useState('');
  const [rawInput, setRawInput] = useState('');
  const [showPresets, setShowPresets] = useState(false);
  const [initialTime, setInitialTime] = useState(initialDuration || 0);
  const [showTopicSelector, setShowTopicSelector] = useState(false);
  const [startReminder, setStartReminder] = useState<'topic' | 'time' | null>(null);
  const [allowUntargetedSession, setAllowUntargetedSession] = useState(false);
  const [sidebarGuide, setSidebarGuide] = useState<'topic' | 'time' | null>(null);
  const sidebarGuideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previousRunningRef = useRef(state.running);
  const finalizedSessionIdRef = useRef<string | null>(null);
  const handleSoundVolumeChange = useCallback(
    (value: number) => {
      setSoundVolume(value, true);
    },
    [setSoundVolume],
  );
  const handleSoundMuteToggle = useCallback(() => {
    setSoundMuted(!soundMuted, true);
  }, [setSoundMuted, soundMuted]);
  const { topics, loading: topicsLoading, fetchTopics } = useTopics(user);
  const activateSidebarGuide = useCallback((area: 'topic' | 'time') => {
    setSidebarGuide(area);
    if (sidebarGuideTimeoutRef.current) {
      clearTimeout(sidebarGuideTimeoutRef.current);
    }
    const timeout = (typeof window === 'undefined' ? setTimeout : window.setTimeout)(() => {
      setSidebarGuide(null);
      sidebarGuideTimeoutRef.current = null;
    }, 5000);
    sidebarGuideTimeoutRef.current = timeout;
  }, []);
  const releaseSidebarGuide = useCallback(
    (area?: 'topic' | 'time') => {
      setSidebarGuide((prev) => {
        if (!prev) return prev;
        if (area && prev !== area) return prev;
        return null;
      });
    },
    [],
  );
  const remindTopicSelection = useCallback(() => {
    setStartReminder('topic');
    setAllowUntargetedSession(true);
    activateSidebarGuide('topic');
  }, [activateSidebarGuide]);
  const remindDurationSelection = useCallback(() => {
    setStartReminder('time');
    activateSidebarGuide('time');
  }, [activateSidebarGuide]);
  const dismissReminder = useCallback(() => {
    setStartReminder(null);
  }, []);

  useEffect(() => {
    const prevRunning = previousRunningRef.current;
    if (!prevRunning && state.running && state.phase !== 'idle') {
      playEffect('session_start');
    } else if (prevRunning && !state.running && state.phase !== 'idle') {
      playEffect('session_pause');
    }
    previousRunningRef.current = state.running;
  }, [playEffect, state.phase, state.running]);

  useEffect(() => {
    const currentId = (lastFinalizedSession as any)?.id ?? null;
    if (currentId && finalizedSessionIdRef.current !== currentId) {
      finalizedSessionIdRef.current = currentId;
      playEffect('session_complete');
    } else if (!currentId) {
      finalizedSessionIdRef.current = null;
    }
  }, [lastFinalizedSession, playEffect]);

  const decoratedSelectedTopic = useMemo<(SessionTopic & Partial<TopicRecord> & EmojiCarrier) | null>(() => {
    if (!selectedTopic) return null;
    const selectedId =
      selectedTopic.topic_id ??
      ((selectedTopic as unknown as TopicRecord | undefined)?.id ?? null);
    const selectedName = selectedTopic.name ?? null;

    const matchById =
      selectedId != null
        ? topics.find((topic) => topic.topic_id === selectedId || topic.id === selectedId)
        : undefined;
    const matchByName =
      !matchById && selectedName
        ? topics.find((topic) => topic.name === selectedName)
        : undefined;
    const match = matchById ?? matchByName;

    if (match) {
      return {
        ...selectedTopic,
        ...match,
        topic_id: match.topic_id ?? selectedTopic.topic_id ?? null,
        name: match.name ?? selectedTopic.name,
      };
    }
    return selectedTopic as SessionTopic & EmojiCarrier;
  }, [selectedTopic, topics]);

  const sessionSidebarTopic = useMemo<TopicRecord | null>(() => {
    if (!decoratedSelectedTopic) return null;
    const derivedId =
      (decoratedSelectedTopic as unknown as TopicRecord)?.id ??
      decoratedSelectedTopic.topic_id ??
      decoratedSelectedTopic.name ??
      'current-topic';
    return {
      ...(decoratedSelectedTopic as Record<string, unknown>),
      id: String(derivedId),
      topic_id: decoratedSelectedTopic.topic_id ?? null,
      name: decoratedSelectedTopic.name,
    } as TopicRecord;
  }, [decoratedSelectedTopic]);

  const displayTopic = decoratedSelectedTopic ?? selectedTopic;
  const displayTopicEmoji = extractTopicEmoji(displayTopic as (EmojiCarrier | null));
  const displayTopicColor = useMemo(() => {
    if (!displayTopic || typeof (displayTopic as any)?.accent_color !== 'string') {
      return null;
    }
    return resolveTopicAccentColor((displayTopic as any).accent_color);
  }, [displayTopic]);

  const {
    presets: timePresets,
    presetOptions,
    loading: timePresetLoading,
    addPreset,
    deletePreset,
    reorderPresets,
  } = useSessionTimePresets();
  const {
    preference: topicSortPreference,
    setPreference: setTopicSortPreference,
    ready: topicSortReady,
  } = useTopicSortPreference();
  const [showPomodoroSettings, setShowPomodoroSettings] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [completedTopic, setCompletedTopic] = useState<any>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [pauseStartedAt, setPauseStartedAt] = useState<number | null>(null);
  const [pauseElapsed, setPauseElapsed] = useState<number>(0);
  const [showNotesSidebar, setShowNotesSidebar] = useState(false);
  const [showTodoSidebar, setShowTodoSidebar] = useState(false);
  const [sessionTodosState, setSessionTodosState] = useState(sessionTodos);
  const [sessionNotesState, setSessionNotesState] = useState(sessionNotes);
  const [sessionStats, setSessionStats] = useState<any | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCustomizationSidebar, setShowCustomizationSidebar] = useState(false);
  const [lastSessionId, setLastSessionId] = useState<any>(null);
  const previousTopicRef = useRef<any>(null);
  const lastIntentKeyRef = useRef<number | null>(null);
  const defaultTitleRef = useRef<string | null>(null);
  const [storedFocusSeconds, setStoredFocusSeconds] = useState<number | null>(null);
  const latestStudyElapsedRef = useRef<number>(0);
  const previousPhaseRef = useRef(state.phase);
  const [fullscreenSidebarHotEdge, setFullscreenSidebarHotEdge] = useState(false);
  const [fullscreenSidebarKeyVisible, setFullscreenSidebarKeyVisible] = useState(false);
  const [isSidebarPointerActive, setIsSidebarPointerActive] = useState(false);
  const [sidebarOverlayHold, setSidebarOverlayHold] = useState(false);
  const sidebarEdgeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sidebarOverlayReleaseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const originalBodyBgRef = useRef<string | null>(null);
  const originalHtmlBgRef = useRef<string | null>(null);

  const isRunning = isFinalizing ? false : state.running;
  const remainingTime = isFinalizing ? 0 : state.remaining;
  useEffect(() => {
    if (startReminder === 'topic' && selectedTopic) {
      dismissReminder();
      releaseSidebarGuide('topic');
      setAllowUntargetedSession(false);
    }
  }, [startReminder, selectedTopic, dismissReminder, releaseSidebarGuide]);
  useEffect(() => {
    if (startReminder === 'time' && (rawInput.length > 0 || remainingTime > 0)) {
      dismissReminder();
      releaseSidebarGuide('time');
    }
  }, [startReminder, rawInput, remainingTime, dismissReminder, releaseSidebarGuide]);

  useEffect(() => {
    if (sidebarGuide !== null) return;
    if (sidebarGuideTimeoutRef.current) {
      clearTimeout(sidebarGuideTimeoutRef.current);
      sidebarGuideTimeoutRef.current = null;
    }
  }, [sidebarGuide]);

  useEffect(() => () => {
    if (sidebarGuideTimeoutRef.current) {
      clearTimeout(sidebarGuideTimeoutRef.current);
      sidebarGuideTimeoutRef.current = null;
    }
  }, []);
  const isBreak = state.phase === 'short_break' || state.phase === 'long_break';
  const isPomodoro = state.mode === 'pomodoro';
  const isPausedBreak = state.mode === 'custom' && hasStarted && !isRunning && state.phase === 'study';

  const sidebarPresets = useMemo(() => presetOptions.slice(0, 4), [presetOptions]);
  const showSidebarCustomization = Boolean(enableCustomization && sidebarOptions?.showCustomizationEntry);
  const sidebarNavbarAwareProps =
    typeof sidebarOptions?.navbarAware === 'boolean'
      ? { navbarAware: sidebarOptions.navbarAware }
      : undefined;

  const [pomodoroSettings, setPomodoroSettings] = useState({
    studyDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    cycles: 4,
  });

  const backgroundMedia = useMemo(() => {
    if (!timerBackground) return null;
    const { type, src } = timerBackground;
    if (!type || !src) return null;
    if (type !== 'image' && type !== 'video') return null;
    return { type, src };
  }, [timerBackground]);

  useEffect(() => {
    registerWidget(
      TIMER_WIDGET_IDS.container,
      'sessions',
      TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.container],
    );
    registerWidget(
      TIMER_WIDGET_IDS.text,
      'sessions',
      TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.text],
    );
    registerWidget(
      TIMER_WIDGET_IDS.background,
      'sessions',
      TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.background],
    );
    registerWidget(
      TIMER_WIDGET_IDS.sound,
      'sessions',
      TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.sound],
    );
    return () => {
      unregisterWidget(TIMER_WIDGET_IDS.container);
      unregisterWidget(TIMER_WIDGET_IDS.text);
      unregisterWidget(TIMER_WIDGET_IDS.background);
      unregisterWidget(TIMER_WIDGET_IDS.sound);
    };
  }, [registerWidget, unregisterWidget]);

  useEffect(() => {
    if (!topicSortReady) return;
    void fetchTopics({
      sortField: topicSortPreference.field,
      sortDirection: topicSortPreference.direction,
    });
  }, [fetchTopics, topicSortPreference, topicSortReady]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    const className = 'timer-fullscreen-active';
    const elements: Element[] = [];

    if (document.body) {
      elements.push(document.body);
    }

    if (document.documentElement) {
      elements.push(document.documentElement);
    }

    elements.forEach((element) => {
      element.classList.toggle(className, isFullscreen);
    });

    return () => {
      elements.forEach((element) => {
        element.classList.remove(className);
      });
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (!isFullscreen) {
      setFullscreenSidebarHotEdge(false);
      setFullscreenSidebarKeyVisible(false);
      setIsSidebarPointerActive(false);
    }
  }, [isFullscreen]);

  useEffect(() => {
    setSessionNotesState(sessionNotes);
  }, [sessionNotes]);

  useEffect(() => {
    setSessionTodosState(sessionTodos);
  }, [sessionTodos]);

  useEffect(() => {
    return () => {
      if (sidebarEdgeTimeoutRef.current) {
        clearTimeout(sidebarEdgeTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (selectedTopic) {
      previousTopicRef.current = selectedTopic;
    }
  }, [selectedTopic]);

  const allowFullscreenToggle = layoutOptions?.allowFullscreen !== false;
  const clampHeightLayout = Boolean(layoutOptions?.clampHeight);
  const clampPaddingClass = clampHeightLayout ? 'pb-12' : 'pb-24';

  const toggleFullscreen = useCallback(() => {
    if (!allowFullscreenToggle) return;
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, [allowFullscreenToggle]);

  useEffect(() => {
    if (allowFullscreenToggle) return;
    if (!isFullscreen) return;
    setIsFullscreen(false);
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen?.();
    }
  }, [allowFullscreenToggle, isFullscreen]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTypingTarget =
        !!target && (tag === 'input' || tag === 'textarea' || target.isContentEditable);
      if (isTypingTarget && key !== 'escape') return;

      if (key === 'f') {
        if (!allowFullscreenToggle) return;
        event.preventDefault();
        toggleFullscreen();
        return;
      }

      if (key === 'escape') {
        if (showNotesSidebar) {
          event.preventDefault();
          setShowNotesSidebar(false);
          return;
        }
        if (showTodoSidebar) {
          event.preventDefault();
          setShowTodoSidebar(false);
          return;
        }
        if (document.fullscreenElement && allowFullscreenToggle) {
          event.preventDefault();
          document.exitFullscreen?.();
        }
        return;
      }

      if (!isFullscreen) return;

      if (key === 's') {
        event.preventDefault();
        setFullscreenSidebarKeyVisible((prev) => !prev);
        return;
      }

      if (key === 't' && enableSidebars) {
        event.preventDefault();
        setShowTodoSidebar((prev) => !prev);
        return;
      }

      if (key === 'n' && enableSidebars) {
        event.preventDefault();
        setShowNotesSidebar((prev) => !prev);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [toggleFullscreen, isFullscreen, showNotesSidebar, showTodoSidebar, enableSidebars, allowFullscreenToggle]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (defaultTitleRef.current === null) {
      defaultTitleRef.current = document.title;
    }
    return () => {
      if (defaultTitleRef.current) {
        document.title = defaultTitleRef.current;
      }
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const timeString = formatTime(isPausedBreak ? Math.max(0, pauseElapsed) : remainingTime);
    const prefix = (isPausedBreak || isBreak) ? 'Break' : (selectedTopic && selectedTopic.name) || 'Study';
    document.title = `${prefix} - ${timeString}`;
  }, [formatTime, isBreak, isPausedBreak, pauseElapsed, remainingTime, selectedTopic]);

  useEffect(() => {
    if (!isPomodoro) return;
    const nextSettings = {
      studyDuration: Math.round(state.settings.studyDuration / 60) || 0,
      shortBreakDuration: Math.round(state.settings.shortBreakDuration / 60) || 0,
      longBreakDuration: Math.round(state.settings.longBreakDuration / 60) || 0,
      cycles: state.settings.cycles,
    };
    setPomodoroSettings((current) => {
      if (
        current.studyDuration === nextSettings.studyDuration &&
        current.shortBreakDuration === nextSettings.shortBreakDuration &&
        current.longBreakDuration === nextSettings.longBreakDuration &&
        current.cycles === nextSettings.cycles
      ) {
        return current;
      }
      return nextSettings;
    });
  }, [isPomodoro, state.settings]);

  const quickAddTimes = [
    { label: '+5m', value: 5 * 60 },
    { label: '+20m', value: 20 * 60 },
    { label: '+40m', value: 40 * 60 },
  ];
  const showQuickAddControls =
    isRunning && !isBreak && !isPomodoro && !isPausedBreak;

  const showExitButton = hasStarted || isRunning;

  const pomodoroAccent = '#CEABB1';

  const timerSurfaceId = 'sessions';
  const HEADER_WIDGET_ID = 'block:header';
  const TEXT_WIDGET_ID = TIMER_WIDGET_IDS.text;
  const CONTAINER_WIDGET_ID = TIMER_WIDGET_IDS.container;
  const BACKGROUND_WIDGET_ID = TIMER_WIDGET_IDS.background;
  const containerBlockDefaults: TimerContainerBlockLayout = useMemo(
    () => ({ ...TIMER_BLOCK_DEFAULTS[TIMER_BLOCK_IDS.timerContainer] } as TimerContainerBlockLayout),
    [],
  );

  const headerBlockDefaults: TimerHeaderBlockConfig = useMemo(
    () => ({ ...TIMER_BLOCK_DEFAULTS[TIMER_BLOCK_IDS.header] } as TimerHeaderBlockConfig),
    [],
  );

  const hexToRgba = (hex: string, opacity: number) => {
    if (!hex) return 'transparent';
    const trimmed = hex.replace('#', '');
    const bigint = parseInt(trimmed, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };
  const containerConfig = useCustomizationWidgetValue(TIMER_WIDGET_IDS.container) as TimerContainerConfig;
  const textConfig = useCustomizationWidgetValue(TIMER_WIDGET_IDS.text) as TimerTextConfig;
  const backgroundOverlayConfig = useCustomizationWidgetValue(TIMER_WIDGET_IDS.background) as TimerBackgroundConfig;
  const soundWidgetValue = useCustomizationWidgetValue(TIMER_WIDGET_IDS.sound) as TimerSoundConfig | undefined;
  const soundWidgetConfig: TimerSoundConfig = useMemo(
    () => ({
      ...TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.sound],
      ...(soundWidgetValue ?? {}),
    }),
    [soundWidgetValue],
  );
  const [containerBlockLayoutAny] = useCustomizableBlock(
    TIMER_BLOCK_IDS.timerContainer,
    timerSurfaceId,
    containerBlockDefaults,
  );
  const containerBlockLayoutRaw = containerBlockLayoutAny as TimerContainerBlockLayout;

  const [headerBlockConfigAny] = useCustomizableBlock(
    TIMER_BLOCK_IDS.header,
    timerSurfaceId,
    headerBlockDefaults,
  );
  const headerBlockConfigRaw = headerBlockConfigAny as TimerHeaderBlockConfig;

  const containerBlockLayout: TimerContainerBlockLayout = useMemo(
    () => ({
      ...containerBlockLayoutRaw,
      marginTop: normalizeNumber(
        containerBlockLayoutRaw.marginTop,
        containerBlockDefaults.marginTop,
      ),
      marginBottom: normalizeNumber(
        containerBlockLayoutRaw.marginBottom,
        containerBlockDefaults.marginBottom,
      ),
      padding: normalizeNumber(
        containerBlockLayoutRaw.padding,
        containerBlockDefaults.padding,
      ),
      verticalOffset: normalizeNumber(
        containerBlockLayoutRaw.verticalOffset,
        containerBlockDefaults.verticalOffset,
      ),
      // `alignment` flows through from the spread; no need to touch it
    }),
    [containerBlockLayoutRaw, containerBlockDefaults],
  );

  const headerBlockConfig: TimerHeaderBlockConfig = useMemo(
    () => ({
      ...headerBlockConfigRaw,
      gapToTimer: normalizeNumber(
        headerBlockConfigRaw.gapToTimer,
        headerBlockDefaults.gapToTimer,
      ),
    }),
    [headerBlockConfigRaw, headerBlockDefaults],
  );
  const timerSoundShowInline = Boolean(soundWidgetConfig.showInlineControls);

  const isTimerSurfaceEditing = isCustomizationMode && activeSurfaceId === timerSurfaceId;
  const containerAlignmentStyles = useMemo(() => {
    switch (containerBlockLayout.alignment) {
      case 'left':
        return { marginLeft: '0', marginRight: 'auto' };
      case 'right':
        return { marginLeft: 'auto', marginRight: '0' };
      case 'center':
      default:
        return { marginLeft: 'auto', marginRight: 'auto' };
    }
  }, [containerBlockLayout.alignment]);
  const containerWrapperStyle = useMemo(
    () => ({
      maxWidth: `${containerConfig.maxWidth}px`,
      ...containerAlignmentStyles,
      marginTop: `${containerBlockLayout.marginTop}px`,
      marginBottom: `${containerBlockLayout.marginBottom}px`,
    }),
    [
      containerConfig.maxWidth,
      containerBlockLayout.marginTop,
      containerBlockLayout.marginBottom,
      containerAlignmentStyles,
    ],
  );
  const normalizedContainerOpacity = useMemo(
    () => normalizeContainerOpacity(containerConfig.backgroundOpacity),
    [containerConfig.backgroundOpacity],
  );
  const containerSurfaceStyle = useMemo(
    () => ({
      borderRadius: `${containerConfig.borderRadius}px`,
      backgroundColor: hexToRgba(containerConfig.backgroundColor, normalizedContainerOpacity),
      padding: `${containerBlockLayout.padding}px`,
      width: '100%',
    }),
    [
      containerConfig.borderRadius,
      containerConfig.backgroundColor,
      normalizedContainerOpacity,
      containerBlockLayout.padding,
    ],
  );

  const idleTimerSurface = !hasStarted && state.phase === 'idle';
  const timerTextStyles = useMemo(
    () => {
      const adjustedFontSize = idleTimerSurface ? Math.max(48, Math.round(textConfig.fontSize * 0.92)) : textConfig.fontSize;
      return {
        color: textConfig.color,
        fontSize: `${adjustedFontSize}px`,
        fontWeight: textConfig.fontWeight,
        lineHeight: 1.05,
        letterSpacing: '-0.02em',
        opacity: idleTimerSurface ? 0.9 : 1,
        transition: 'opacity 200ms ease, font-size 200ms ease',
      };
    },
    [idleTimerSurface, textConfig.color, textConfig.fontSize, textConfig.fontWeight],
  );
  const backgroundDefaults = TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.background];
  const overlayColor =
    backgroundOverlayConfig?.overlayColor ||
    timerBgColor ||
    backgroundDefaults.overlayColor;
  const overlayOpacity =
    typeof backgroundOverlayConfig?.overlayOpacity === "number"
      ? backgroundOverlayConfig.overlayOpacity
      : typeof timerBgOpacity === "number"
        ? timerBgOpacity
        : backgroundDefaults.overlayOpacity;
  const overlayBlur =
    typeof backgroundOverlayConfig?.blur === "number"
      ? backgroundOverlayConfig.blur
      : backgroundDefaults.blur;

  const pageOverlayColor = useMemo(
    () => hexToRgba(overlayColor, overlayOpacity),
    [overlayColor, overlayOpacity],
  );
  const pageOverlayStyles = useMemo(
    () => ({
      backgroundColor: pageOverlayColor,
      backdropFilter: `blur(${overlayBlur}px)`,
    }),
    [pageOverlayColor, overlayBlur],
  );

  const modeLabelStyles = useMemo(
    () => ({
      color: timerFontColor,
      opacity: 0.55,
    }),
    [timerFontColor],
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const body = document.body;
    const html = document.documentElement;

    if (originalBodyBgRef.current === null) {
      originalBodyBgRef.current = body.style.backgroundColor || '';
    }
    if (originalHtmlBgRef.current === null) {
      originalHtmlBgRef.current = html.style.backgroundColor || '';
    }

    if (pageOverlayColor) {
      body.style.backgroundColor = pageOverlayColor;
      html.style.backgroundColor = pageOverlayColor;
    } else {
      body.style.backgroundColor = originalBodyBgRef.current || '';
      html.style.backgroundColor = originalHtmlBgRef.current || '';
    }

    return () => {
      body.style.backgroundColor = originalBodyBgRef.current || '';
      html.style.backgroundColor = originalHtmlBgRef.current || '';
    };
  }, [pageOverlayColor]);

  useEffect(() => {
    if (isTimerSurfaceEditing && !selectedWidgetId) {
      selectWidget(TIMER_WIDGET_IDS.container);
    }
  }, [isTimerSurfaceEditing, selectWidget, selectedWidgetId]);

  const handleWidgetSelect = useCallback(
    (event: React.MouseEvent, widgetId: string) => {
      if (!isTimerSurfaceEditing) return;
      event.stopPropagation();
      selectWidget(widgetId);
    },
    [isTimerSurfaceEditing, selectWidget],
  );

  const getSelectionClasses = useCallback(
    (widgetId: string) => {
      if (!isTimerSurfaceEditing) return '';
      const base = 'transition-all duration-200';
      return selectedWidgetId === widgetId
        ? `${base} ring-2 ring-[#CEABB1] shadow-[0_0_25px_rgba(206,171,177,0.3)]`
        : `${base} ring-1 ring-white/15 hover:ring-white/40`;
    },
    [isTimerSurfaceEditing, selectedWidgetId],
  );
  const getSelectionScale = useCallback(
    (widgetId: string) => (selectedWidgetId === widgetId ? 1.01 : 1),
    [selectedWidgetId],
  );

  const handleTimerDisplayAreaClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (isTimerSurfaceEditing) {
      handleWidgetSelect(event, TEXT_WIDGET_ID);
      return;
    }
    handleTimerClick();
  };
  const handleHeaderBlockClick = (event: React.MouseEvent) => {
    if (!isTimerSurfaceEditing) return;
    event.stopPropagation();
    selectWidget(HEADER_WIDGET_ID);
  };
  const handlePageBackgroundClick = useCallback(
    (event: React.MouseEvent) => {
      if (!isTimerSurfaceEditing) return;
      event.stopPropagation();
      selectWidget(BACKGROUND_WIDGET_ID);
    },
    [BACKGROUND_WIDGET_ID, isTimerSurfaceEditing, selectWidget],
  );

  const clearPauseTracking = useCallback(() => {
    setPauseStartedAt(null);
    setPauseElapsed(0);
  }, []);

  useEffect(() => {
    if (isRunning) {
      setShowPresets(false);
      setShowTopicSelector(false);
      setShowPomodoroSettings(false);
    }
  }, [isRunning]);

  useEffect(() => {
    if (initialTopic) {
      selectTopic(initialTopic);
    }
  }, [initialTopic, selectTopic]);

  useEffect(() => {
    if (!sessionIntentKey || activeSessionId) return;
    if (lastIntentKeyRef.current === sessionIntentKey) return;
    lastIntentKeyRef.current = sessionIntentKey;

    if (initialDuration && initialDuration > 0) {
      setInitialTime(initialDuration);
      if (autostart) {
        setHasStarted(true);
        startCustom(initialDuration);
        clearPauseTracking();
      } else {
        primeCustomSession(initialDuration);
        setHasStarted(false);
        clearPauseTracking();
      }
    }
  }, [
    sessionIntentKey,
    initialDuration,
    autostart,
    activeSessionId,
    startCustom,
    primeCustomSession,
    clearPauseTracking,
  ]);

  useEffect(() => {
    if (remainingTime > 0 && initialTime === 0) {
      setInitialTime(remainingTime);
    }
  }, [remainingTime, initialTime]);

  const handleCancelEdit = useCallback(() => {
    setIsEditing(false);
    setRawInput('');
    setInputTime('');
    // Optional: return keyboard focus to the main play button
    playButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!isEditing) return;

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const el = editFormRef.current;
      const targetNode = e.target as Node | null;
      if (!el) return;
      if (el.contains(targetNode)) return;
      if (playButtonRef.current && playButtonRef.current.contains(targetNode as Node)) {
        return;
      }
      handleCancelEdit();
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown, { passive: true });

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [isEditing, handleCancelEdit]);


  const handleNotesSaveLocal = async (notes: string) => {
    setSessionNotesState(notes);
    await onNotesSave(notes);
  };

  useEffect(() => {
    if (pauseStartedAt == null) return;
    if (typeof window === 'undefined') return;
    const tick = () => {
      setPauseElapsed(Math.max(0, Math.floor((Date.now() - pauseStartedAt) / 1000)));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearInterval(id);
    };
  }, [pauseStartedAt]);

  useEffect(() => {
    if (state.running || state.phase !== 'study') {
      clearPauseTracking();
    }
  }, [state.running, state.phase, clearPauseTracking]);

  const handleTodosChangeLocal = async (todos: any[]) => {
    setSessionTodosState(todos);
    await onTodosChange(todos);
  };

  const handleTimerClick = () => {
    if (isTimerSurfaceEditing) return;
    if (!isRunning && !isEditing) {
      setRawInput('');
      setInputTime('');
      setIsEditing(true);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value.replace(/\D/g, '');
    setRawInput(raw);
    raw = raw.slice(-6);
    const padded = raw.padStart(6, '0');
    const hours = padded.slice(0, 2);
    const minutes = padded.slice(2, 4);
    const seconds = padded.slice(4, 6);
    setInputTime(`${hours}:${minutes}:${seconds}`);
  };



  const handleTimeSubmit = async (e?: React.FormEvent): Promise<boolean> => {
    if (e?.preventDefault) e.preventDefault();
    if (!selectedTopic && !allowUntargetedSession) {
      remindTopicSelection();
      return false;
    }
    if (!rawInput) {
      remindDurationSelection();
      setIsEditing(false);
      return false;
    }
    const parts = inputTime.split(':').map((value) => Number(value) || 0);
    while (parts.length < 3) parts.unshift(0);
    const [initialHours = 0, initialMinutes = 0, initialSeconds = 0] = parts;
    let hours = initialHours;
    let minutes = initialMinutes;
    let seconds = initialSeconds;
    if (seconds > 60) {
      minutes += Math.trunc(seconds / 60);
      seconds = ((seconds / 60) - Math.trunc(seconds / 60)) * 60;
    }
    if (minutes > 60) {
      hours += Math.trunc(minutes / 60);
      minutes = ((minutes / 60) - Math.trunc(minutes / 60)) * 60;
    }
    const total = hours * 3600 + minutes * 60 + seconds;
    if (total > 0) {
      await startCustom(total);
      clearPauseTracking();
      setInitialTime(total);
      setIsEditing(false);
      setHasStarted(true);
      dismissReminder();
      releaseSidebarGuide('time');
      if (selectedTopic) {
        setAllowUntargetedSession(false);
      }
      return true;
    }
    remindDurationSelection();
    return false;
  };

  const handleStart = (): boolean => {
    if (!selectedTopic && !allowUntargetedSession) {
      remindTopicSelection();
      return false;
    }
    if (remainingTime > 0) {
      start();
      setHasStarted(true);
      setInitialTime((prev) => (prev === 0 ? remainingTime : prev));
      dismissReminder();
      releaseSidebarGuide('time');
      if (selectedTopic) {
        setAllowUntargetedSession(false);
      }
      return true;
    }
    remindDurationSelection();
    return false;
  };

  const handlePause = () => {
    if (!isRunning) return;
    pause();
    setPauseElapsed(0);
    setPauseStartedAt(Date.now());
  };

  const handleBreakToggle = () => {
    if (!isPomodoro) {
      return;
    }
    clearPauseTracking();
    breakPress();
  };

  const handleExit = async () => {
    await reset({ interrupted: true });
    setHasStarted(false);
    setInitialTime(0);
    clearPauseTracking();
  };

  const handleAddTime = (seconds: number) => {
    if (!isRunning) return;
    addTime(seconds);
  };

  const handlePresetSelect = async (seconds: number) => {
    if (!selectedTopic && !allowUntargetedSession) {
      remindTopicSelection();
      return;
    }
    if (seconds <= 0) {
      remindDurationSelection();
      return;
    }
    await startCustom(seconds);
    clearPauseTracking();
    setInitialTime(seconds);
    setHasStarted(true);
    setShowPresets(false);
    setIsEditing(false);
    dismissReminder();
    releaseSidebarGuide('time');
    if (selectedTopic) {
      setAllowUntargetedSession(false);
    }
  };

  const handleTopicSelect = (topic: any) => {
    selectTopic(topic);
    setShowTopicSelector(false);
    dismissReminder();
    releaseSidebarGuide('topic');
    setAllowUntargetedSession(false);
  };

  const handleInlineTopicOpen = useCallback(
    (event?: React.MouseEvent<HTMLButtonElement>) => {
      if (isTimerSurfaceEditing) return;
      event?.stopPropagation();
      setShowTopicSelector(true);
      dismissReminder();
      releaseSidebarGuide('topic');
    },
    [dismissReminder, isTimerSurfaceEditing, releaseSidebarGuide],
  );

  const handlePomodoroClick = () => {
    if (!enablePomodoro) return;
    if (hasStarted || isRunning) return;
    setShowPomodoroSettings(true);
  };

  const handlePomodoroSettingsChange = (settings: any) => {
    setPomodoroSettings(settings);
  };

  const handleStartPomodoro = () => {
    setShowPomodoroSettings(false);
    setHasStarted(true);
    const toSeconds = (value: number) => Math.max(0, Math.round(Number(value) || 0) * 60);
    const settingsInSeconds = {
      studyDuration: toSeconds(pomodoroSettings.studyDuration),
      shortBreakDuration: toSeconds(pomodoroSettings.shortBreakDuration),
      longBreakDuration: toSeconds(pomodoroSettings.longBreakDuration),
      cycles: Math.max(1, Math.round(Number(pomodoroSettings.cycles) || 1)),
    };
    setInitialTime(settingsInSeconds.studyDuration);
    startPomodoro(settingsInSeconds);
    clearPauseTracking();
  };

  const handlePlayButtonClick = async () => {
    let didStart = false;
    if (!hasStarted) {
      if (isEditing || remainingTime === 0) {
        didStart = await handleTimeSubmit();
      } else {
        didStart = handleStart();
      }
    } else {
      didStart = handleStart();
    }
    if (didStart) {
      clearPauseTracking();
    }
  };

  const handleSummaryClose = () => {
    setShowSummary(false);
    setCompletedTopic(null);
    setLastSessionId(null);
    setSessionStats(null);
    void handleNotesSaveLocal('');
    clearFinalizedSession();
  };

  const handleStartNewSessionFromSummary = (intent?: SessionRestartIntent) => {
    const requestedDuration =
      intent?.durationSec && Number.isFinite(intent.durationSec)
        ? Math.max(60, Math.round(intent.durationSec))
        : null;
    const baseTopic = completedTopic ? { ...completedTopic } : null;
    const resolvedTopic =
      intent && (intent.topicId || intent.topicName)
        ? {
          ...(baseTopic ?? {}),
          topic_id: intent.topicId ?? (baseTopic as any)?.topic_id ?? null,
          name: intent.topicName ?? (baseTopic as any)?.name ?? null,
        }
        : baseTopic;

    handleSummaryClose();
    clearPauseTracking();
    setShowPresets(false);
    setShowTopicSelector(false);
    dismissReminder();
    setShowPomodoroSettings(false);

    if (resolvedTopic) {
      selectTopic(resolvedTopic);
      previousTopicRef.current = resolvedTopic;
      setAllowUntargetedSession(false);
    } else {
      setAllowUntargetedSession(true);
    }

    if (requestedDuration) {
      setIsEditing(false);
      setInitialTime(requestedDuration);
      setHasStarted(true);
      startCustom(requestedDuration);
    } else {
      setHasStarted(false);
      setInitialTime(0);
      setIsEditing(true);
      setRawInput('');
      setInputTime('');
      playButtonRef.current?.focus();
    }
  };

  const coerceSeconds = useCallback((value: unknown): number => {
    if (value == null) return 0;
    if (typeof value === 'number' && Number.isFinite(value)) {
      return Math.max(0, Math.floor(value));
    }
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) return 0;
      const numeric = Number(trimmed);
      if (!Number.isNaN(numeric)) {
        return Math.max(0, Math.floor(numeric));
      }
      const timeMatch = trimmed.match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
      if (timeMatch) {
        const hours = Number(timeMatch[1] ?? 0);
        const minutes = Number(timeMatch[2] ?? 0);
        const seconds = Number(timeMatch[3] ?? 0);
        return Math.max(0, hours * 3600 + minutes * 60 + seconds);
      }
    }
    if (typeof value === 'object') {
      // Some historic rows store nested values e.g. { seconds: 1800 }
      const maybeSeconds = (value as Record<string, unknown>).seconds;
      if (maybeSeconds != null) return coerceSeconds(maybeSeconds);
    }
    return 0;
  }, []);

  useEffect(() => {
    if (!lastFinalizedSession) return;
    // When finalize starts, a placeholder row with empty id is set first.
    // Avoid computing zero metrics from the placeholder; just open the summary UI.
    const rawId = (lastFinalizedSession as any).id;
    const hasRealId = Boolean(rawId && String(rawId).length > 0);
    if (!hasRealId) {
      setShowSummary(true);
      setHasStarted(false);
      return;
    }

    const id = String(rawId);
    setLastSessionId(id);
    setCompletedTopic(previousTopicRef.current);

    const focusSeconds = coerceSeconds(
      (lastFinalizedSession as any).total_seconds ?? (lastFinalizedSession as any).duration ?? 0,
    );
    const breakSeconds = coerceSeconds(
      (lastFinalizedSession as any).break_time ?? (lastFinalizedSession as any).break_seconds ?? 0,
    );
    const pausedSeconds = coerceSeconds(
      (lastFinalizedSession as any).paused_seconds ?? (lastFinalizedSession as any).pause_seconds ?? 0,
    );
    const addedSeconds = coerceSeconds(
      (lastFinalizedSession as any).added_time ?? (lastFinalizedSession as any).added_seconds ?? 0,
    );

    setSessionStats({
      focusSeconds,
      breakSeconds,
      pausedSeconds,
      pauseCount: (lastFinalizedSession as any).pause_count ?? null,
      addedSeconds,
      startTime: (lastFinalizedSession as any).start_time || null,
      endTime: (lastFinalizedSession as any).end_time || null,
      isPomodoroSession: Boolean((lastFinalizedSession as any).pomodoro),
    });
    setShowSummary(true);
    setHasStarted(false);
  }, [coerceSeconds, lastFinalizedSession]);

  useEffect(() => {
    if (state.phase === 'study') {
      latestStudyElapsedRef.current = elapsedStudySeconds;
    }
  }, [elapsedStudySeconds, state.phase]);

  useEffect(() => {
    const previousPhase = previousPhaseRef.current;
    const isCurrentBreak = state.phase === 'short_break' || state.phase === 'long_break';
    const enteredBreak = isCurrentBreak && previousPhase === 'study';

    if (enteredBreak) {
      const focusValue = Math.max(0, latestStudyElapsedRef.current);
      setStoredFocusSeconds(focusValue);
    }

    if (state.phase === 'study' || state.phase === 'idle') {
      setStoredFocusSeconds(null);
    }

    previousPhaseRef.current = state.phase;
  }, [state.phase]);

  const fullscreenSidebarForceOpen =
    isFullscreen && (fullscreenSidebarKeyVisible || fullscreenSidebarHotEdge || isSidebarPointerActive);

  const guidanceSidebarActive = Boolean(sidebarGuide);
  const sidebarShouldStayOpen = Boolean(fullscreenSidebarForceOpen || sidebarOverlayHold || guidanceSidebarActive);
  const timerHighlightActive = sidebarGuide === 'time';

  const handleSidebarPointerZoneChange = useCallback(
    (active: boolean) => {
      setIsSidebarPointerActive(active);
      if (active && sidebarGuide) {
        releaseSidebarGuide(sidebarGuide);
      }
      if (!active && !fullscreenSidebarKeyVisible) {
        setFullscreenSidebarHotEdge(false);
      }
    },
    [fullscreenSidebarKeyVisible, releaseSidebarGuide, sidebarGuide],
  );

  const handleFullscreenEdgeEnter = useCallback(() => {
    if (sidebarEdgeTimeoutRef.current) {
      clearTimeout(sidebarEdgeTimeoutRef.current);
      sidebarEdgeTimeoutRef.current = null;
    }
    setFullscreenSidebarHotEdge(true);
  }, []);

  const handleFullscreenEdgeLeave = useCallback(() => {
    if (sidebarEdgeTimeoutRef.current) {
      clearTimeout(sidebarEdgeTimeoutRef.current);
    }
    sidebarEdgeTimeoutRef.current = setTimeout(() => {
      if (!isSidebarPointerActive && !fullscreenSidebarKeyVisible) {
        setFullscreenSidebarHotEdge(false);
      }
    }, 80);
  }, [fullscreenSidebarKeyVisible, isSidebarPointerActive]);

  const overlaySidebarLockActive =
    showPresets || showTopicSelector || showNotesSidebar || showTodoSidebar || showPomodoroSettings;

  useEffect(() => {
    // Keep the sessions sidebar expanded while interacting with overlays (and briefly after).
    if (overlaySidebarLockActive) {
      if (!sidebarOverlayHold) {
        setSidebarOverlayHold(true);
      }
      if (sidebarOverlayReleaseTimeoutRef.current) {
        clearTimeout(sidebarOverlayReleaseTimeoutRef.current);
        sidebarOverlayReleaseTimeoutRef.current = null;
      }
      return;
    }

    if (!sidebarOverlayHold) return;

    sidebarOverlayReleaseTimeoutRef.current = setTimeout(() => {
      setSidebarOverlayHold(false);
      sidebarOverlayReleaseTimeoutRef.current = null;
    }, SIDEBAR_OVERLAY_COOLDOWN_MS);

    return () => {
      if (sidebarOverlayReleaseTimeoutRef.current) {
        clearTimeout(sidebarOverlayReleaseTimeoutRef.current);
        sidebarOverlayReleaseTimeoutRef.current = null;
      }
    };
  }, [overlaySidebarLockActive, sidebarOverlayHold]);

  const pomodoroStatus = useMemo(() => {
    if (!isPomodoro) return null;
    // When a Pomodoro set is finished we end in 'idle'. Hide the banner.
    if (state.phase === 'idle') return null;
    const cycles = Math.max(1, state.settings.cycles);
    const completed = state.completedSessions;
    const cycleIndex = state.phase === 'study' ? completed : Math.max(0, completed - 1);
    const boundedCycle = Math.min(cycles - 1, Math.max(0, cycleIndex));
    const nextDuration =
      state.phase === 'study'
        ? (completed + 1) % cycles === 0
          ? state.settings.longBreakDuration
          : state.settings.shortBreakDuration
        : state.settings.studyDuration;
    return {
      cycle: boundedCycle,
      totalCycles: cycles,
      isStudy: state.phase === 'study',
      isLongBreak: state.phase === 'long_break',
      nextDuration,
    };
  }, [isPomodoro, state.completedSessions, state.phase, state.settings]);

  const resolvedPhaseLabel = (() => {
    if (isFinalizing) return 'Completed';
    if (state.phase === 'idle') return hasStarted ? 'Completed' : 'Ready';
    if (isPomodoro && pomodoroStatus) {
      if (!isRunning) return 'Paused';
      return pomodoroStatus.isStudy ? 'Studying' : 'Break';
    }
    if (state.phase === 'short_break' || state.phase === 'long_break') {
      return isRunning ? 'Break' : 'Paused';
    }
    if (state.phase === 'study') {
      return isRunning ? 'Studying' : 'Paused';
    }
    return 'Ready';
  })();

  const headerText = resolvedPhaseLabel;

  const displayTimeString = formatTime(isPausedBreak ? Math.max(0, pauseElapsed) : remainingTime);
  const modeLabel = resolvedPhaseLabel;
  const resolvedModeLabel = modeLabel;

  const statusInfo = useMemo(() => {
    if (isFinalizing) return null;

    const focusSnapshot =
      storedFocusSeconds !== null
        ? storedFocusSeconds
        : Math.max(0, latestStudyElapsedRef.current || elapsedStudySeconds);

    if (isPausedBreak) {
      return {
        label: 'Stored Focus',
        value: formatTime(focusSnapshot),
      };
    }
    if (!isRunning && hasStarted && state.phase === 'study') {
      return {
        label: 'Paused',
        value: pauseElapsed > 0 ? formatTime(Math.max(0, pauseElapsed)) : null,
      };
    }
    if (isRunning && state.phase === 'study') {
      return {
        label: 'Focus',
        value: formatTime(Math.max(0, elapsedStudySeconds)),
      };
    }
    if (isBreak) {
      return {
        label: 'Stored Focus',
        value: formatTime(focusSnapshot),
      };
    }
    return null;
  }, [
    elapsedStudySeconds,
    formatTime,
    hasStarted,
    isBreak,
    isFinalizing,
    isPausedBreak,
    isRunning,
    pauseElapsed,
    state.phase,
    storedFocusSeconds,
  ]);

  return (
    <>
      <SessionsSidebar
        presets={sidebarPresets}
        selectedTopic={sessionSidebarTopic}
        topics={topics}
        topicsLoading={topicsLoading}
        onSelectPreset={handlePresetSelect}
        onSelectTopic={handleTopicSelect}
        onOpenPresetOverlay={() => setShowPresets(true)}
        onOpenTopicOverlay={() => setShowTopicSelector(true)}
        headerText={headerText}
        statusInfo={statusInfo}
        fullscreenMode={isFullscreen}
        forceExpanded={sidebarShouldStayOpen}
        onInteractionZoneChange={handleSidebarPointerZoneChange}
        highlightSections={{
          topics: sidebarGuide === 'topic',
          time: sidebarGuide === 'time',
        }}
        soundVolume={soundVolume}
        soundMuted={soundMuted}
        onSoundVolumeChange={handleSoundVolumeChange}
        onSoundMuteToggle={handleSoundMuteToggle}
        {...(sidebarNavbarAwareProps ?? {})}
        showCustomizationEntry={showSidebarCustomization}
        {...(showSidebarCustomization && {
          onOpenCustomization: () => setShowCustomizationSidebar(true),
        })}
        {...(sidebarOptions?.interactionGuards && {
          interactionGuards: sidebarOptions.interactionGuards,
        })}
        {...(!isRunning && {
          onManualEntry: handleTimerClick
        })}
        {...(enableSidebars && {
          onOpenNotes: () => setShowNotesSidebar(true),
          onOpenTodos: () => setShowTodoSidebar(true),
        })}
        {...(enablePomodoro && {
          onOpenPomodoro: handlePomodoroClick,
        })}
      />
      {isFullscreen && (
        <div
          aria-hidden="true"
          className="fixed left-0 top-0 z-[80] h-full w-3 opacity-0"
          onMouseEnter={handleFullscreenEdgeEnter}
          onMouseLeave={handleFullscreenEdgeLeave}
        />
      )}
      <div
        className={
          clampHeightLayout
            ? 'relative flex h-full w-full overflow-hidden'
            : `relative min-h-screen w-full ${isFullscreen ? 'overflow-hidden' : ''}`
        }
      >
        {allowFullscreenToggle && !isFullscreen && (
          <CustomTooltip content="Press F to toggle fullscreen" placement="left">
            <button
              type="button"
              onClick={toggleFullscreen}
              className="absolute top-6 right-6 z-[60] flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white transition hover:border-white/50 hover:bg-black/80"
              aria-label="Enter fullscreen"
            >
              <IconArrowsMaximize size={22} />
            </button>
          </CustomTooltip>
        )}
        <motion.div
          className={`absolute inset-0 ${getSelectionClasses(BACKGROUND_WIDGET_ID)}`}
          animate={{ scale: getSelectionScale(BACKGROUND_WIDGET_ID) }}
          style={{ pointerEvents: isTimerSurfaceEditing ? 'auto' : 'none' }}
        >
          {backgroundMedia ? (
            <TimerBackground type={backgroundMedia.type} src={backgroundMedia.src} />
          ) : (
            <div className="absolute inset-0 bg-black" />
          )}
          <div className="absolute inset-0" style={pageOverlayStyles} />
          {isTimerSurfaceEditing ? (
            <button
              type="button"
              aria-label="Edit timer background"
              className="absolute inset-0 cursor-pointer bg-transparent border-none p-0"
              onClick={handlePageBackgroundClick}
            />
          ) : null}
        </motion.div>
        <div
          className={`relative z-10 flex ${clampHeightLayout ? 'min-h-full' : 'min-h-screen'
            } w-full flex-col items-center justify-center px-4 ${clampPaddingClass} sm:px-6`}
        >
          <motion.div
            className={`w-full transition-all duration-200 ${getSelectionClasses(
              CONTAINER_WIDGET_ID,
            )} ${isTimerSurfaceEditing ? 'cursor-pointer rounded-[40px] p-1.5' : ''}`}
            animate={{
              scale: getSelectionScale(CONTAINER_WIDGET_ID),
              x: 0,
              y: containerBlockLayout.verticalOffset,
            }}
            style={containerWrapperStyle}
            onClick={
              isTimerSurfaceEditing
                ? (event) => handleWidgetSelect(event, CONTAINER_WIDGET_ID)
                : undefined
            }
          >
            <div className="relative flex flex-col items-center" style={containerSurfaceStyle}>
              {headerBlockConfig.visible && (
                <motion.div
                  className={`w-full text-center ${getSelectionClasses(HEADER_WIDGET_ID)} ${isTimerSurfaceEditing ? 'rounded-2xl px-4 py-2' : ''
                    }`}
                  animate={{ scale: getSelectionScale(HEADER_WIDGET_ID) }}
                  style={{ marginBottom: headerBlockConfig.gapToTimer }}
                  onClick={handleHeaderBlockClick}
                >
                  <div className="flex flex-col items-center gap-2 text-center">
                    <span
                      className="text-[0.78rem] font-semibold uppercase tracking-[0.3em]"
                      style={modeLabelStyles}
                    >
                      {resolvedModeLabel}
                    </span>
                    {headerBlockConfig.showTopic && (
                      <button
                        type="button"
                        onClick={handleInlineTopicOpen}
                        className="group inline-flex items-center gap-1.5 text-base font-medium hover:cursor-pointer transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CEABB1]/60"
                        style={{
                          color: displayTopicColor || timerFontColor,
                        }}
                      >
                        <span className="flex items-center gap-1">
                          {displayTopicEmoji ?? (
                            <span className="text-lg leading-none" aria-hidden="true">
                              {displayTopicEmoji}
                            </span>
                          )}
                          <span>{displayTopic ? displayTopic.name : 'Choose a topic'}</span>
                        </span>
                        {!displayTopic && (
                          <IconChevronRight
                            size={16}
                            aria-hidden="true"
                            className="transition-all text-white duration-150 group-hover:translate-x-0.5"
                          />
                        )}
                      </button>
                    )}
                  </div>
                  {headerBlockConfig.showPomodoroCTA && enablePomodoro && !hasStarted && (
                    <div className="mt-4 flex justify-center">
                      <CustomButton
                        onClick={handlePomodoroClick}
                        sx={{
                          bgcolor: 'rgba(206, 171, 177, 0.18)',
                          color: timerFontColor,
                          borderColor: pomodoroAccent,
                          borderRadius: '9999px',
                          px: 2.5,
                          py: 0.5,
                          fontSize: '0.78rem',
                          fontWeight: 500,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          '& .MuiButton-startIcon': { margin: 0 },
                          '&:hover': {
                            bgcolor: pomodoroAccent,
                            color: '#1f2937',
                          },
                        }}
                        startIcon={<IconClock size={18} />}
                      >
                        Start Pomodoro
                      </CustomButton>
                    </div>
                  )}
                </motion.div>
              )}


              <motion.div
                className={`w-full text-center ${getSelectionClasses(TEXT_WIDGET_ID)} ${isTimerSurfaceEditing ? 'rounded-2xl px-4 py-1.5' : ''
                  }`}
                animate={{ scale: getSelectionScale(TEXT_WIDGET_ID) }}
                onClick={handleTimerDisplayAreaClick}
              >
                <PinkHolo active={timerHighlightActive} className="w-full">
                  {isEditing ? (
                    <form
                      ref={editFormRef}
                      onSubmit={handleTimeSubmit}
                      className="text-center"
                      onClick={(e) => e.stopPropagation()} // prevent parent onClick
                    >
                      <input
                        type="text"
                        value={inputTime}
                        onChange={handleInputChange}
                        className="h-[100px] w-full appearance-none bg-transparent text-center font-bold focus:outline-none"
                        style={timerTextStyles}
                        placeholder="0:00:00"
                        autoFocus
                      />
                    </form>
                  ) : (
                    <AnimatedTimerText
                      timeString={displayTimeString}
                      className="font-bold"
                      style={timerTextStyles}
                    />
                  )}
                </PinkHolo>
              </motion.div>
              {statusInfo && (
                <div className="mt-6 text-center">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/60 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white/80">
                    <span>{statusInfo.label}</span>
                    {statusInfo.value && (
                      <span className="font-mono normal-case text-white/90">{statusInfo.value}</span>
                    )}
                  </span>
                </div>
              )}
              {isEditing && (
                <p className="mt-3 text-center text-[11px] tracking-wide text-white/60">
                  Press Enter or hit Start to begin
                </p>
              )}

              <motion.div className="z-[30] mt-8 flex w-full flex-col items-center gap-5">
                {showQuickAddControls && (
                  <div className="w-full max-w-md">
                    <QuickAddButtons
                      times={quickAddTimes}
                      onAdd={handleAddTime}
                    />
                  </div>
                )}
                {startReminder && (
                  <div className="w-full max-w-xs">
                    <NotificationComponent
                      variant="inline"
                      isVisible
                      onClose={dismissReminder}
                      duration={5000}
                      position="top"
                      className="w-full text-left"
                    >
                      {startReminder === 'topic' ? (
                        <>
                          <p>Try selecting a topic to study!</p>
                          <span className="mt-1 block text-xs" style={{ color: timerFontColor, opacity: 0.6 }}>
                            Open the Sessions sidebar on the left and choose what you want to focus on before starting.
                          </span>
                          {topics.length === 0 && (
                            <div className="mt-2 flex flex-col items-center">
                              <CustomTooltip content="Create topics here">
                                <Link
                                  href="/topics"
                                  className="inline-flex items-center gap-2 text-sm text-white transition-colors hover:text-[#CEABB1]"
                                >
                                  <IconArrowRight size={16} aria-hidden />
                                  <span>Or create a topic here</span>
                                </Link>
                              </CustomTooltip>
                              <span className="mt-1 text-xs" style={{ color: timerFontColor, opacity: 0.6 }}>
                                Add some topics!
                              </span>
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          <p>Add a session duration to start the timer.</p>
                          <span className="mt-1 text-xs" style={{ color: timerFontColor, opacity: 0.6 }}>
                            Tap the timer to type a length or pick a time preset from the Sessions sidebar.
                          </span>
                        </>
                      )}
                    </NotificationComponent>
                  </div>
                )}

                <div className="flex w-full flex-col items-center gap-4">
                  {(() => {
                    const primaryBaseSx = {
                      borderRadius: '9999px',
                      px: 4,
                      py: 1.5,
                      minWidth: '160px',
                      minHeight: '54px',
                      fontSize: '1rem',
                      fontWeight: 600,
                      bgcolor: '#CEABB1',
                      color: '#ffffff',
                      '&:hover': {
                        bgcolor: '#E5C7CC',
                      },
                    } as const;

                    let primaryLabel = 'Start';
                    let primaryHandler: () => void | Promise<void> = handlePlayButtonClick;

                    if (hasStarted) {
                      if (isBreak && isRunning) {
                        primaryLabel = 'Resume';
                        primaryHandler = handleBreakToggle;
                      } else if (isRunning) {
                        primaryLabel = 'Pause';
                        primaryHandler = handlePause;
                      } else {
                        primaryLabel = 'Resume';
                      }
                    }

                    return (
                      <div className="flex flex-col items-center gap-4">
                        <div className="flex flex-wrap items-center justify-center gap-3">
                          <CustomButton
                            type="button"
                            ref={!hasStarted ? playButtonRef : undefined}
                            onClick={primaryHandler}
                            sx={primaryBaseSx}
                            startIcon={primaryLabel === 'Pause' ? <IconPlayerPauseFilled size={20} /> : <IconPlayerPlayFilled size={20} />}
                          >
                            {primaryLabel}
                          </CustomButton>
                          {showExitButton && (
                            <CustomButton
                              type="button"
                              onClick={handleExit}
                              sx={{
                                borderRadius: '9999px',
                                px: 4,
                                py: 1.5,
                                minWidth: '140px',
                                minHeight: '54px',
                                fontSize: '1rem',
                                fontWeight: 600,
                                bgcolor: '#F44336',
                                color: '#ffffff',
                                '&:hover': {
                                  bgcolor: '#ff6659',
                                },
                              }}
                              startIcon={<IconX size={20} />}
                            >
                              Stop
                            </CustomButton>
                          )}
                        </div>
                        {timerSoundShowInline && (
                          <div className="w-full max-w-md">
                            <CustomSoundSlider
                              value={soundVolume}
                              muted={soundMuted}
                              onChange={handleSoundVolumeChange}
                              onMuteToggle={handleSoundMuteToggle}
                              label="Timer Volume"
                              compact
                            />
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </motion.div>

            </div>
          </motion.div>
        </div>


        {/* Pomodoro Settings Sidebar */}
        {enablePomodoro && (
          <PomodoroSettings
            isOpen={showPomodoroSettings}
            onClose={() => setShowPomodoroSettings(false)}
            settings={pomodoroSettings}
            onSettingsChange={handlePomodoroSettingsChange}
            onStart={handleStartPomodoro}
            variant="overlay"
          />
        )}

        <SessionSummary
          isVisible={showSummary}
          onClose={handleSummaryClose}
          onStartNewSession={handleStartNewSessionFromSummary}
          sessionStats={sessionStats}
          topic={completedTopic}
          sessionId={lastSessionId}
          initialNotes={sessionNotesState}
          onNotesSave={handleNotesSaveLocal}
          isFinalizing={isFinalizing}
        />

        <OverlayPage
          isOpen={showPresets}
          onClose={() => setShowPresets(false)}
          title="Manage time presets"
          maxWidthClassName="max-w-2xl"
          surfaceColor="var(--color-bg-primary)"
        >
          <TimePresetManager
            presets={timePresets}
            loading={timePresetLoading}
            onSelect={handlePresetSelect}
            onAdd={(seconds) => addPreset({ seconds })}
            onDelete={deletePreset}
            onReorder={reorderPresets}
          />
        </OverlayPage>

        <OverlayPage
          isOpen={showTopicSelector}
          onClose={() => setShowTopicSelector(false)}
          title="Pick a topic"
          maxWidthClassName="max-w-lg"
          surfaceColor="var(--color-bg-primary)"
        >
          <TopicPanel
            topics={topics}
            loading={topicsLoading}
            onSelect={handleTopicSelect}
            sortPreference={topicSortPreference}
            onSortPreferenceChange={setTopicSortPreference}
          />
        </OverlayPage>

        {enableSidebars && (
          <SessionNotesSidebar
            isOpen={showNotesSidebar}
            onClose={() => setShowNotesSidebar(false)}
            initialNotes={sessionNotesState}
            onSave={handleNotesSaveLocal}
            variant="overlay"
          />
        )}

        {enableSidebars && (
          <SessionTodoSidebar
            isOpen={showTodoSidebar}
            onClose={() => setShowTodoSidebar(false)}
            initialTodos={sessionTodosState}
            onChange={handleTodosChangeLocal}
            variant="overlay"
          />
        )}

        {enableCustomization && (
          <TimerCustomizationSidebar
            isOpen={showCustomizationSidebar}
            onClose={() => setShowCustomizationSidebar(false)}
            variant="overlay"
          />
        )}
      </div>
      {isFinalizing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          aria-label="Saving session overlay"
        >
          <div className="rounded-lg border border-white/10 bg-black/80 px-6 py-4 text-white">
            Saving your session…
          </div>
        </div>
      )}

    </>
  );
};

export default Timer;
