'use client';
import React, { useState, useEffect, useRef } from 'react';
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
import { useSession } from '@/lib/hooks/sessions/useSessionContext';
import { usePomodoro } from '@/lib/hooks/sessions/usePomodoroContext';
import { useTimerPreferences } from '@/lib/hooks/sessions/useTimerPreferences';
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
    remainingTime,
    isRunning,
    formatTime,
    startTimer,
    pauseTimer,
    endTimer,
    isBreak,
    startBreak,
    handleBreakEnd,
    selectedTopic,
    setSelectedTopic,
    addTime,
    activeSessionId,
  } = useSession();

  const {
    isPomodoro,
    startPomodoro,
    handlePomodoroCycleEnd,
    getPomodoroStatus,
    pomodoroSettings,
    setPomodoroSettings,
    endPomodoroTimer,
  } = usePomodoro();

  const {
    timerBackground,
    timerFontColor,
    timerBgColor,
    timerBgOpacity,
    timerBgRadius,
    timerBgEnabled,
  } = useTimerPreferences();

  const [isEditing, setIsEditing] = useState(false);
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
  const pomodoroTransitionRef = useRef(false);

  useEffect(() => {
    setSessionNotesState(sessionNotes);
  }, [sessionNotes]);

  useEffect(() => {
    setSessionTodosState(sessionTodos);
  }, [sessionTodos]);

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
      setSelectedTopic(initialTopic);
    }
  }, [initialTopic, setSelectedTopic]);

  useEffect(() => {
    if (initialDuration && !activeSessionId) {
      setInitialTime(initialDuration);
      startTimer(initialDuration);
    }
  }, [initialDuration, startTimer, activeSessionId]);

  useEffect(() => {
    if (remainingTime > 0 && initialTime === 0) {
      setInitialTime(remainingTime);
    }
  }, [remainingTime, initialTime]);

  useEffect(() => {
    if (!isPomodoro) {
      pomodoroTransitionRef.current = false;
    }
  }, [isPomodoro]);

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
      await startTimer(total);
      setInitialTime(total);
      setIsEditing(false);
    }
  };

  const handleStart = async () => {
    if (!selectedTopic && !hasShownTopicReminder) {
      setShowTopicReminder(true);
      setHasShownTopicReminder(true);
      return;
    }
    if (remainingTime > 0) {
      await startTimer(remainingTime);
      setHasStarted(true);
      setInitialTime(remainingTime);
    }
  };

  const handlePause = () => {
    pauseTimer();
  };

  const handleBreakToggle = () => {
    if (isBreak) {
      handleBreakEnd();
    } else {
      startBreak();
    }
  };

  const handleExit = async () => {
    await endTimer();
    if (isPomodoro) {
      await endPomodoroTimer();
    }
    setShowSummary(true);
    setCompletedTopic(selectedTopic);
    setLastSessionId(activeSessionId);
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
    await startTimer(seconds);
    setInitialTime(seconds);
    setHasStarted(true);
    setShowPresets(false);
    setIsEditing(false);
  };

  const handleTopicSelect = (topic: any) => {
    setSelectedTopic(topic);
    setShowTopicSelector(false);
  };

  const handlePomodoroClick = () => {
    setShowPomodoroSettings(true);
  };

  const handlePomodoroSettingsChange = (settings: any) => {
    setPomodoroSettings(settings);
  };

  const handleStartPomodoro = () => {
    setShowPomodoroSettings(false);
    setHasStarted(true);
    startPomodoro(pomodoroSettings);
  };

  const handlePlayButtonClick = async () => {
    if (!hasStarted) {
      if (isEditing || remainingTime === 0) {
        await handleTimeSubmit();
      } else {
        await handleStart();
      }
    } else {
      await handleStart();
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    if (!isPomodoro) return;
    if (!activeSessionId) return;
    if (isRunning || remainingTime > 0) return;
    if (pomodoroTransitionRef.current) return;

    pomodoroTransitionRef.current = true;

    const processPomodoroTransition = async () => {
      try {
        if (!isBreak) {
          const cycleResult = await handlePomodoroCycleEnd();
          if (!cycleResult) return;

          if (cycleResult.shouldEnd) {
            await endPomodoroTimer();
            return;
          }

          if (cycleResult.isBreak && cycleResult.duration > 0) {
            setHasStarted(true);
            setInitialTime(cycleResult.duration);
            await startTimer(cycleResult.duration, true);
          }
        } else {
          const status = getPomodoroStatus();
          if (!status) return;

          await handleBreakEnd(status.nextDuration);
          setHasStarted(true);
          setInitialTime(status.nextDuration);
        }
      } catch (err) {
        console.error('Pomodoro transition error:', err);
      } finally {
        pomodoroTransitionRef.current = false;
      }
    };

    processPomodoroTransition();
  }, [
    isPomodoro,
    activeSessionId,
    isRunning,
    remainingTime,
    isBreak,
    handlePomodoroCycleEnd,
    getPomodoroStatus,
    startTimer,
    handleBreakEnd,
    endPomodoroTimer,
  ]);

  const pomodoroStatus = getPomodoroStatus();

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
            <h2 className="text-2xl font-bold">
              {isPomodoro
                ? `Pomodoro ${pomodoroStatus?.cycle + 1}/${pomodoroStatus?.totalCycles} - ${pomodoroStatus?.isStudy ? 'Study' : pomodoroStatus?.isLongBreak ? 'Long Break' : 'Short Break'}`
                : isBreak
                  ? 'Break Time'
                  : 'Study Time'}
            </h2>
            <p className="text-sm opacity-80" style={{ color: timerFontColor }}>
              {selectedTopic ? `Topic: ${selectedTopic.name}` : 'No topic selected'}
            </p>
          </div>
          <div className="mb-6 text-center" onClick={handleTimerClick}>
            {isEditing ? (
              <form onSubmit={handleTimeSubmit} className="text-center">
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
        onClose={() => { setShowSummary(false); setCompletedTopic(null); handleNotesSaveLocal(''); }}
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
