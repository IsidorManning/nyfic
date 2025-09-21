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
import { motion, AnimatePresence } from 'framer-motion';
import {
  IconPlayerPlay,
  IconPlayerPause,
  IconX,
  IconMoon,
  IconClock,
  IconBook,
  IconArrowRight,
  IconArrowsMaximize,
  IconArrowsMinimize,
  IconBrush,
} from '@tabler/icons-react';
import { IconButton } from '@mui/material';
import { CustomButton } from '@/components/ui';
import { useTimerPreferences } from '@/lib/timer/context/hooks/useTimerPreferences';
import { useAuth } from '@/lib/AuthContext';
import { useTopics } from '@/lib/hooks/useTopics';
import SessionSettingsButton from '@/components/sessions/SessionSettingsButton';
import PomodoroSettings from '@/components/sessions/PomodoroSettings';
import SessionSummary from '@/components/sessions/SessionSummary';
import AnimatedTimerText from '@/components/sessions/AnimatedTimerText';
import QuickAddButtons from '@/components/sessions/QuickAddButtons';
import PresetsPanel from '@/components/sessions/PresetsPanel';
import TopicPanel from '@/components/sessions/TopicPanel';
import CustomTooltip from '@/components/CustomTooltip';
import { useNotificationComponent } from '@/lib/TimerContext';
import SessionNotesSidebar from '@/components/sessions/SessionNotesSidebar';
import SessionTodoSidebar from '@/components/sessions/SessionTodoSidebar';
import SessionToolsMenu from '@/components/sessions/SessionToolsMenu';
import TimerBackground from '@/components/sessions/TimerBackground';
import TimerCustomizationSidebar from '@/components/sessions/TimerCustomizationSidebar';
import UnderlineLink from '@/components/UnderlineLink';
import { useSessionEngine } from '@/lib/timer/context/SessionEngineProvider';

interface TimerProps {
  initialDuration?: number;
  initialTopic?: any;
  sessionNotes: string;
  onNotesSave: (notes: string) => Promise<void> | void;
  sessionTodos: any[];
  onTodosChange: (todos: any[]) => Promise<void> | void;
}

const Timer: React.FC<TimerProps> = ({
  initialDuration,
  initialTopic,
  sessionNotes,
  onNotesSave,
  sessionTodos,
  onTodosChange,
}) => {
  const { user } = useAuth() as any;
  const NotificationComponent = useNotificationComponent();

  const {
    state,
    start,
    pause,
    addTime,
    reset,
    startCustom,
    startPomodoro,
    breakPress,
    selectTopic,
    selectedTopic,
    activeSessionId,
    formatTime,
    lastFinalizedSession,
    clearFinalizedSession,
  } = useSessionEngine();

  const {
    timerBackground,
    timerFontColor,
    timerBgColor,
    timerBgOpacity,
    timerBgRadius,
    timerBgEnabled,
  } = useTimerPreferences();

  const [isEditing, setIsEditing] = useState(false);
  const editFormRef = useRef<HTMLFormElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const playButtonRef = useRef<HTMLButtonElement | null>(null);
  const [inputTime, setInputTime] = useState('');
  const [rawInput, setRawInput] = useState('');
  const [showPresets, setShowPresets] = useState(false);
  const [initialTime, setInitialTime] = useState(initialDuration || 0);
  const [showTopicSelector, setShowTopicSelector] = useState(false);
  const [showTopicReminder, setShowTopicReminder] = useState(false);
  const [hasShownTopicReminder, setHasShownTopicReminder] = useState(false);
  const { topics, loading: topicsLoading } = useTopics(user);
  const [showPomodoroSettings, setShowPomodoroSettings] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [completedTopic, setCompletedTopic] = useState<any>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [showNotesSidebar, setShowNotesSidebar] = useState(false);
  const [showTodoSidebar, setShowTodoSidebar] = useState(false);
  const [sessionTodosState, setSessionTodosState] = useState(sessionTodos);
  const [sessionNotesState, setSessionNotesState] = useState(sessionNotes);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showCustomizationSidebar, setShowCustomizationSidebar] = useState(false);
  const [lastSessionId, setLastSessionId] = useState<any>(null);
  const previousTopicRef = useRef<any>(null);
  const defaultTitleRef = useRef<string | null>(null);

  const isRunning = state.running;
  const remainingTime = state.remaining;
  const isBreak = state.phase === 'short_break' || state.phase === 'long_break';
  const isPomodoro = state.mode === 'pomodoro';

  const [pomodoroSettings, setPomodoroSettings] = useState({
    studyDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    cycles: 4,
  });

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
    setSessionNotesState(sessionNotes);
  }, [sessionNotes]);

  useEffect(() => {
    setSessionTodosState(sessionTodos);
  }, [sessionTodos]);

  useEffect(() => {
    if (selectedTopic) {
      previousTopicRef.current = selectedTopic;
    }
  }, [selectedTopic]);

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
    const timeString = formatTime(remainingTime);
    const prefix = isBreak ? 'Break' : (selectedTopic && selectedTopic.name || 'Study');
    document.title = `${prefix} - ${timeString}`;
  }, [formatTime, isBreak, remainingTime, selectedTopic]);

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

  const presets = [
    { label: '30 minutes', value: 30 * 60 },
    { label: '45 minutes', value: 45 * 60 },
    { label: '1 hour', value: 60 * 60 },
    { label: '1.5 hours', value: 90 * 60 },
    { label: '2 hours', value: 120 * 60 },
  ];

  const quickAddTimes = [
    { label: '+5m', value: 5 * 60 },
    { label: '+20m', value: 20 * 60 },
    { label: '+40m', value: 40 * 60 },
  ];

  const pomodoroAccent = '#CEABB1';

  const hexToRgba = (hex: string, opacity: number) => {
    if (!hex) return 'transparent';
    const trimmed = hex.replace('#', '');
    const bigint = parseInt(trimmed, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };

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
    if (initialDuration && !activeSessionId) {
      setInitialTime(initialDuration);
      startCustom(initialDuration);
    }
  }, [initialDuration, startCustom, activeSessionId]);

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
      if (el && !el.contains(e.target as Node)) {
        // clicked outside the form
        handleCancelEdit(); // your existing cancel helper from step 1–3
      }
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

  const handleTodosChangeLocal = async (todos: any[]) => {
    setSessionTodosState(todos);
    await onTodosChange(todos);
  };

  const handleTimerClick = () => {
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



  const handleTimeSubmit = async (e?: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!selectedTopic && !hasShownTopicReminder) {
      setShowTopicReminder(true);
      setHasShownTopicReminder(true);
      return;
    }
    setHasStarted(true);
    if (!rawInput) {
      setIsEditing(false);
      return;
    }
    const parts = inputTime.split(':').map(Number);
    while (parts.length < 3) parts.unshift(0);
    let [hours, minutes, seconds] = parts;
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
      setInitialTime(total);
      setIsEditing(false);
    }
  };

  const handleStart = () => {
    if (!selectedTopic && !hasShownTopicReminder) {
      setShowTopicReminder(true);
      setHasShownTopicReminder(true);
      return;
    }
    if (remainingTime > 0) {
      start();
      setHasStarted(true);
      setInitialTime((prev) => (prev === 0 ? remainingTime : prev));
    }
  };

  const handlePause = () => {
    pause();
  };

  const handleBreakToggle = () => {
    breakPress();
  };

  const handleExit = async () => {
    await reset({ interrupted: true });
    setHasStarted(false);
    setInitialTime(0);
  };

  const handleAddTime = (seconds: number) => {
    if (!isRunning) return;
    addTime(seconds);
  };

  const handlePresetSelect = async (seconds: number) => {
    if (!selectedTopic && !hasShownTopicReminder) {
      setShowTopicReminder(true);
      setHasShownTopicReminder(true);
      return;
    }
    await startCustom(seconds);
    setInitialTime(seconds);
    setHasStarted(true);
    setShowPresets(false);
    setIsEditing(false);
  };

  const handleTopicSelect = (topic: any) => {
    selectTopic(topic);
    setShowTopicSelector(false);
  };

  const handlePomodoroClick = () => {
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
  };

  const handlePlayButtonClick = async () => {
    if (!hasStarted) {
      if (isEditing || remainingTime === 0) {
        await handleTimeSubmit();
      } else {
        handleStart();
      }
    } else {
      handleStart();
    }
  };

  useEffect(() => {
    if (!lastFinalizedSession) return;
    setLastSessionId(lastFinalizedSession.id ? String(lastFinalizedSession.id) : null);
    setCompletedTopic(previousTopicRef.current);
    setShowSummary(true);
    setHasStarted(false);
  }, [lastFinalizedSession]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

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

  const headerText = React.useMemo(() => {
    if (isPomodoro && pomodoroStatus) {
      const phaseLabel = pomodoroStatus.isStudy
        ? 'Study'
        : pomodoroStatus.isLongBreak
          ? 'Long Break'
          : 'Short Break';
      return `Pomodoro ${pomodoroStatus.cycle + 1}/${pomodoroStatus.totalCycles} - ${phaseLabel}`;
    }
    return isBreak ? 'Break Time' : 'Study Time';
  }, [isPomodoro, pomodoroStatus, isBreak]);

  return (
    <div className="relative flex h-screen w-full pb-20 flex-col items-center justify-center">
      <TimerBackground type={timerBackground?.type} src={timerBackground?.src} />
      <div className="w-full max-w-2xl px-6 z-[2] py-8">
        <div className="relative flex flex-col items-center rounded-3xl py-8 opacity-[1.0]">
          {timerBgEnabled && (
            <div
              className="absolute inset-0"
              style={{
                backgroundColor: hexToRgba(timerBgColor, timerBgOpacity),
                borderRadius: `${timerBgRadius}px`,
              }}
            />
          )}
          <div className="flex items-center z-[1]">
            <CustomTooltip
              content="Customize Your Study Sessions"
              title="Customize Your Study Sessions"
              placement="bottom"
            >
              <CustomButton
                onClick={() => setShowCustomizationSidebar(true)}
                className="!border-none !bg-transparent !min-w-[0px]"
                sx={{ color: timerFontColor }}
              >
                <IconBrush size={24} />
              </CustomButton>
            </CustomTooltip>
            <CustomButton
              onClick={toggleFullscreen}
              className="!border-none !bg-transparent !min-w-[0px]"
              sx={{ color: timerFontColor }}
            >
              {isFullscreen ? <IconArrowsMinimize size={24} /> : <IconArrowsMaximize size={24} />}
            </CustomButton>
          </div>
          <div className="mb-4 text-center">
            <h2 className="text-2xl font-bold">{headerText}</h2>
            <p className="text-sm opacity-80" style={{ color: timerFontColor }}>
              {selectedTopic ? `Topic: ${selectedTopic.name}` : 'No topic selected'}
            </p>
          </div>
          {!hasStarted && (
            <div className="mb-6 flex flex-col items-center gap-3 text-center">
              <CustomTooltip
                content="Open Pomodoro to schedule study and break intervals."
                placement="bottom"
              >
                <CustomButton
                  onClick={handlePomodoroClick}
                  sx={{
                    bgcolor: 'rgba(206, 171, 177, 0.18)',
                    color: timerFontColor,
                    borderColor: pomodoroAccent,
                    borderRadius: '9999px',
                    px: 3,
                    py: 1,
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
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
              </CustomTooltip>
            </div>
          )}

          <div className="mb-6 text-center" onClick={handleTimerClick}>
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
                  className="h-[100px] w-full appearance-none bg-transparent text-center text-[50px] font-bold focus:outline-none sm:text-[70px] md:text-[80px] xl:text-[100px]"
                  style={{ color: timerFontColor }}
                  placeholder="0:00:00"
                  autoFocus
                />
                <CustomButton
                  type="submit"
                  className="text-sm sm:text-base font-medium"
                  style={{ color: timerFontColor, marginTop: '12px' }}
                >
                  Press Enter to Start
                </CustomButton>
              </form>
            ) : (
              <AnimatedTimerText
                timeString={formatTime(remainingTime)}
                className="text-[50px] font-bold sm:text-[70px] md:text-[80px] xl:text-[100px]"
                style={{ color: timerFontColor }}
              />
            )}
          </div>

          <div className="flex flex-col items-center gap-4 z-[30]">
            {!isBreak && !isPomodoro && (
              <QuickAddButtons
                times={quickAddTimes}
                onAdd={handleAddTime}
              />
            )}
            <div className="flex items-center justify-center gap-4">
              <AnimatePresence>
                {!isBreak && !isPomodoro && !isRunning && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-wrap justify-center gap-2"
                  >
                    <SessionSettingsButton
                      icon={IconClock}
                      showPanel={showPresets}
                      onMouseEnter={() => setShowPresets(true)}
                      onMouseLeave={() => setShowPresets(false)}
                      panelContent={
                        <PresetsPanel presets={presets} onSelect={handlePresetSelect} />
                      }
                      alignLeft
                    />
                    <NotificationComponent
                      variant="inline"
                      isVisible={showTopicReminder}
                      onClose={() => setShowTopicReminder(false)}
                      duration={5000}
                      position="top"
                      className="w-40"
                    >
                      <p>Try selecting a topic to study!</p>
                      {topics.length === 0 && (
                        <div className="mt-2 flex flex-col items-center">
                          <UnderlineLink
                            href="/topics"
                            icon={IconArrowRight}
                            text="Add topics"
                            iconSize={16}
                            tooltipText="Create topics here"
                          />
                          <span className="mt-1 text-xs" style={{ color: timerFontColor, opacity: 0.6 }}>Add some topics!</span>
                        </div>
                      )}
                    </NotificationComponent>
                    <SessionSettingsButton
                      icon={IconBook}
                      showPanel={showTopicSelector}
                      onMouseEnter={() => setShowTopicSelector(true)}
                      onMouseLeave={() => setShowTopicSelector(false)}
                      panelContent={
                        <TopicPanel topics={topics} loading={topicsLoading} onSelect={handleTopicSelect} />
                      }
                    />
                  </motion.div>
                )}
              </AnimatePresence>
              <SessionToolsMenu
                onPomodoroClick={handlePomodoroClick}
                onOpenNotes={() => setShowNotesSidebar(true)}
                onOpenTodos={() => setShowTodoSidebar(true)}
                disablePomodoro={hasStarted || isRunning}
              />
            </div>

            <div className="relative mx-auto flex w-full max-w-md flex-wrap items-center justify-center gap-4">
              {!isBreak && !isPomodoro && (
                <div>
                  {!isRunning ? (
                    <IconButton
                      onClick={handlePlayButtonClick}
                      sx={{
                        width: 48,
                        height: 48,
                        bgcolor: '#CEABB1',
                        color: timerFontColor,
                        transition: 'background-color 0.3s, transform 0.3s',
                        '&:hover': { scale: 1.05, bgcolor: '#CEABB1' },
                      }}
                    >
                      <IconPlayerPlay size={24} style={{ color: timerFontColor }} />
                    </IconButton>
                  ) : (
                    <IconButton
                      onClick={handlePause}
                      sx={{
                        width: 48,
                        height: 48,
                        bgcolor: '#CEABB1',
                        color: timerFontColor,
                        transition: 'background-color 0.3s, transform 0.3s',
                        '&:hover': { scale: 1.05, bgcolor: '#CEABB1' },
                      }}
                    >
                      <IconPlayerPause size={24} style={{ color: timerFontColor }} />
                    </IconButton>
                  )}
                </div>
              )}
              <AnimatePresence>
                {isRunning && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    <CustomTooltip
                      content="Study Timers: Take a 5-minute break to refresh your mind"
                      arrow
                      placement="top"
                      sx={{
                        '& .MuiTooltip-tooltip': {
                          backgroundColor: 'rgba(0, 0, 0, 0.8)',
                          color: 'white',
                          fontSize: '0.875rem',
                          padding: '8px 12px',
                          borderRadius: '4px',
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                        },
                        '& .MuiTooltip-arrow': {
                          color: 'rgba(0, 0, 0, 0.8)',
                        },
                      }}
                    >
                      <button
                        onClick={handleBreakToggle}
                        className={`w-12 h-12 rounded-full transition-all duration-200 ease-in-out hover:scale-105 cursor-pointer flex items-center justify-center ${isBreak
                          ? 'bg-gradient-to-r from-[#4A90E2] to-[#9B51E0]'
                          : 'bg-black hover:bg-black'
                          }`}
                      >
                        <IconMoon size={24} style={{ color: timerFontColor }} />
                      </button>
                    </CustomTooltip>
                  </motion.div>
                )}
              </AnimatePresence>

              <IconButton
                onClick={handleExit}
                sx={{
                  width: 48,
                  height: 48,
                  bgcolor: '#F44336',
                  color: timerFontColor,
                  transition: 'background-color 0.3s, transform 0.3s',
                  '&:hover': { scale: 1.05, bgcolor: '#F44336' },
                }}
              >
                <IconX size={24} />
              </IconButton>
            </div>
          </div>
        </div>
      </div>


      {/* Pomodoro Settings Sidebar */}
      <PomodoroSettings
        isOpen={showPomodoroSettings}
        onClose={() => setShowPomodoroSettings(false)}
        settings={pomodoroSettings}
        onSettingsChange={handlePomodoroSettingsChange}
        onStart={handleStartPomodoro}
      />

      <SessionSummary
        isVisible={showSummary}
        onClose={() => {
          setShowSummary(false);
          setCompletedTopic(null);
          setLastSessionId(null);
          handleNotesSaveLocal('');
          clearFinalizedSession();
        }}
        topic={completedTopic}
        sessionId={lastSessionId}
        initialNotes={sessionNotesState}
        onNotesSave={handleNotesSaveLocal}
      />

      <SessionNotesSidebar
        isOpen={showNotesSidebar}
        onClose={() => setShowNotesSidebar(false)}
        initialNotes={sessionNotesState}
        onSave={handleNotesSaveLocal}
      />

      <SessionTodoSidebar
        isOpen={showTodoSidebar}
        onClose={() => setShowTodoSidebar(false)}
        initialTodos={sessionTodosState}
        onChange={handleTodosChangeLocal}
      />

      <TimerCustomizationSidebar
        isOpen={showCustomizationSidebar}
        onClose={() => setShowCustomizationSidebar(false)}
      />
    </div>
  );
};

export default Timer;
