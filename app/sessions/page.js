"use client";
import React, { useState, useEffect } from 'react';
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
import { useTimerContext } from '@/lib/TimerContext';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { useTopics } from '@/lib/hooks/useTopics';
import SessionSettingsButton from '@/components/sessions/SessionSettingsButton';
import PomodoroSettings from '@/components/sessions/PomodoroSettings';
import SessionSummary from '@/components/sessions/SessionSummary';
import AnimatedTimerText from '@/components/sessions/AnimatedTimerText';
import QuickAddButtons from '@/components/sessions/QuickAddButtons';
import PresetsPanel from '@/components/sessions/PresetsPanel';
import TopicPanel from '@/components/sessions/TopicPanel';
import CustomTooltip from '@/components/CustomTooltip';
import InlinePopup from '@/components/InlinePopup';
import AnalysisLink from '@/components/UnderlineLink';
import SessionNotesSidebar from '@/components/sessions/SessionNotesSidebar';
import SessionTodoSidebar from '@/components/sessions/SessionTodoSidebar';
import SessionToolsMenu from '@/components/sessions/SessionToolsMenu';
import TimerBackground from '@/components/sessions/TimerBackground';
import TimerCustomizationSidebar from '@/components/sessions/TimerCustomizationSidebar';

const Timer = ({ initialDuration, initialTopic }) => {
  const { user } = useAuth();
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
    isPomodoro,
    startPomodoro,
    handlePomodoroCycleEnd,
    getPomodoroStatus,
    selectedTopic,
    setSelectedTopic,
    pomodoroSettings,
    setPomodoroSettings,
    addTime,
    addStudyTime,
    activeSessionId,
    timerBackground,
    timerFontColor,
    timerBgColor,
    timerBgOpacity,
    timerBgRadius,
    timerBgEnabled,
  } = useTimerContext();

  const [isEditing, setIsEditing] = useState(false);
  const [inputTime, setInputTime] = useState('');
  const [rawInput, setRawInput] = useState('');
  const [showPresets, setShowPresets] = useState(false);
  const [initialTime, setInitialTime] = useState(initialDuration || 0);
  const [showTopicSelector, setShowTopicSelector] = useState(false);
  const [showTopicReminder, setShowTopicReminder] = useState(false)
  const [hasShownTopicRemainder, setHasShownTopicRemainder] = useState(false)
  const { topics, loading: topicsLoading } = useTopics(user);
  const [showPomodoroSettings, setShowPomodoroSettings] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [completedTopic, setCompletedTopic] = useState(null);
  const [hasStarted, setHasStarted] = useState(false)
  const [showNotesSidebar, setShowNotesSidebar] = useState(false);
  const [sessionNotes, setSessionNotes] = useState('');
  const [showTodoSidebar, setShowTodoSidebar] = useState(false);
  const [sessionTodos, setSessionTodos] = useState([])
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showCustomizationSidebar, setShowCustomizationSidebar] = useState(false);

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

  const hexToRgba = (hex, opacity) => {
    if (!hex) return 'transparent';
    const trimmed = hex.replace('#', '');
    const bigint = parseInt(trimmed, 16);
    const r = (bigint >> 16) & 255;
    const g = (bigint >> 8) & 255;
    const b = bigint & 255;
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };

  useEffect(() => {
    if (!activeSessionId) {
      setSessionNotes('');
      setSessionTodos([]);
      return;
    }
    const loadSessionData = async () => {
      const { data, error } = await supabase
        .from('active_sessions')
        .select('notes, todos')
        .eq('id', activeSessionId)
        .maybeSingle();
      if (!error && data) {
        setSessionNotes(data.notes || '');
        setSessionTodos(data.todos || []);
      }
    };
    loadSessionData();
  }, [activeSessionId]);

  const handleNotesSave = async (notes) => {
    setSessionNotes(notes);
    if (activeSessionId) {
      await supabase
        .from('active_sessions')
        .update({ notes })
        .eq('id', activeSessionId);
    }
  };

  const handleTodosChange = async (todos) => {
    setSessionTodos(todos);
    if (activeSessionId) {
      await supabase
        .from('active_sessions')
        .update({ todos })
        .eq('id', activeSessionId);
    }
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

  // When reloading the page during an active session, the initial time
  // used for progress may be lost. If there is remaining time but the
  // initial time hasn't been set, initialize it so the progress circle
  // starts from the current remaining time.
  useEffect(() => {
    if (remainingTime > 0 && initialTime === 0) {
      setInitialTime(remainingTime);
    }
  }, [remainingTime, initialTime]);

  const handleStart = async () => {
    if (!selectedTopic && !hasShownTopicRemainder) {
      setShowTopicReminder(true);
      setHasShownTopicRemainder(true);
      return;
    }
    if (remainingTime > 0) {
      await startTimer(remainingTime, isBreak);
      setHasStarted(true);
      setInitialTime(remainingTime);
    }
  };

  const handlePlayButtonClick = async () => {
    if (!hasStarted) {
      if (isEditing || remainingTime === 0) {
        await handleTimeSubmit();
      } else {
        await handleStart();
      }
    }
    else {
      await handleStart();
    }
  };

  const handlePause = async () => {
    await pauseTimer();
  };

  const handleAddTime = async (seconds) => {
    await addTime(seconds);
  };

  const [lastSessionId, setLastSessionId] = useState(null);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => { });
    } else {
      document.exitFullscreen().catch(() => { });
    }
    setIsFullscreen((prev) => !prev);
  };

  const handleExit = async () => {
    setCompletedTopic(selectedTopic);
    const res = await endTimer(false, sessionNotes);
    setLastSessionId(res?.id || null);
    setShowSummary(true);
    setHasStarted(false);
  };

  // Functionality for when timer naturally hits 0
  useEffect(() => {
    if (remainingTime === 0 && hasStarted) {
      if (isPomodoro) {
        if (isBreak) {
          handleBreakEnd();
        } else {
          handlePomodoroCases();
        }
      } else if (isBreak) {
        handleBreakEnd();
      } else {
        handleExit();
      }
    }
  }, [remainingTime]);
  useEffect(() => {
    const navbar = document.getElementById('navbar-container');
    const html = document.documentElement;
    const body = document.body;
    if (navbar) {
      navbar.style.display = isFullscreen ? 'none' : '';
    }
    if (isFullscreen) {
      html.style.overflow = 'hidden';
      body.style.overflow = 'hidden';
      html.style.scrollbarGutter = 'auto';
      html.style.backgroundColor = 'var(--color-bg-primary)';
    } else {
      html.style.overflow = '';
      body.style.overflow = '';
      html.style.scrollbarGutter = '';
      html.style.backgroundColor = '';
    }
    return () => {
      if (navbar) {
        navbar.style.display = '';
      }
      html.style.overflow = '';
      body.style.overflow = '';
      html.style.scrollbarGutter = '';
      html.style.backgroundColor = '';
    };
  }, [isFullscreen]);

  useEffect(() => {
    const handleChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleChange);
    return () => document.removeEventListener('fullscreenchange', handleChange);
  }, []);

  const handlePomodoroCases = async () => {
    /* (handlePomodoroCycleEnd return data)
      shouldEnd: false,
      isBreak: true,
      duration: pomodoroSettings.shortBreakDuration * 60
    */
    await addStudyTime(initialTime);
    const next_cycle_data = await handlePomodoroCycleEnd();

    if (next_cycle_data.shouldEnd === true) {
      // End Pomodoro without marking it as interrupted
      setCompletedTopic(selectedTopic);
      const res = await endTimer(false, sessionNotes);
      setLastSessionId(res?.id || null);
      setShowSummary(true);
    }
    else if (next_cycle_data.shouldEnd === false && next_cycle_data.isBreak === true) {
      await startTimer(next_cycle_data.duration, true);
    } else if (next_cycle_data.shouldEnd === false && next_cycle_data.isBreak === false) {
      await startTimer(next_cycle_data.duration, false);
    }
  };


  const handleTimerClickEvent = () => {
    if (!isRunning && !isEditing) {
      setRawInput('');
      setIsEditing(true);
    }
  };

  const handleInputChange = (e) => {
    let raw = e.target.value.replace(/\D/g, '');
    setRawInput(raw);

    raw = raw.slice(-6);
    const padded = raw.padStart(6, '0');

    const hours = String(parseInt(padded.slice(0, 2), 10));
    const minutes = padded.slice(2, 4);
    const seconds = padded.slice(4, 6);

    const formatted = `${hours}:${minutes}:${seconds}`;
    setInputTime(formatted);
  };

  const handleTimeSubmit = async (e) => {
    if (e && e.preventDefault) {
      e.preventDefault();
    }

    if (!selectedTopic && !hasShownTopicRemainder) {
      setShowTopicReminder(true);
      setHasShownTopicRemainder(true);
      return;
    }

    setHasStarted(true);

    if (!rawInput) {
      setIsEditing(false);
      return;
    }

    const parts = inputTime.split(':').map(Number);

    if (parts.some(isNaN)) {
      alert('Invalid format');
      return;
    }

    while (parts.length < 3) parts.unshift(0);
    let [hours, minutes, seconds] = parts;

    if (seconds > 60) {
      minutes += Math.trunc(seconds / 60)
      seconds = ((seconds / 60) - Math.trunc(seconds / 60)) * 60
    }

    if (minutes > 60) {
      hours += Math.trunc(minutes / 60)
      minutes = ((minutes / 60) - Math.trunc(minutes / 60)) * 60
    }

    const total = hours * 3600 + minutes * 60 + seconds;

    if (total > 0) {

      await startTimer(total);
      setInitialTime(total);
      setIsEditing(false);
    }
  };

  const handleBreakToggle = () => {
    if (isBreak) {
      handleBreakEnd();
    } else {
      startBreak();
    }
  };

  const pomodoroStatus = getPomodoroStatus();

  const handleTopicSelect = (topic) => {
    if (!topic || !topic.topic_id) {
      console.error('Invalid topic selected:', topic);
      return;
    }

    // Ensure we're using the full topic object with string ID
    const selectedTopic = {
      id: String(topic.topic_id), // Use topic_id instead of id
      name: topic.name,
      field: topic.field,
      description: topic.description,
      status: topic.status,
      theoretical: topic.theoretical,
      practical: topic.practical,
      problem_solving: topic.problem_solving,
      recent_practice: topic.recent_practice
    };

    setSelectedTopic(selectedTopic);
    setShowTopicSelector(false);
  };

  const handlePomodoroSettingsChange = (newSettings) => {
    setPomodoroSettings(newSettings);
  };

  const handleStartPomodoro = async () => {

    try {
      // Convert minutes to seconds for the timer
      const settingsInSeconds = {
        ...pomodoroSettings,
        studyDuration: pomodoroSettings.studyDuration * 60,
        shortBreakDuration: pomodoroSettings.shortBreakDuration * 60,
        longBreakDuration: pomodoroSettings.longBreakDuration * 60
      };
      const result = await startPomodoro(settingsInSeconds);
      if (result) {
        setInitialTime(result.remainingTime);
        setHasStarted(true);
      }
      setShowPomodoroSettings(false);
      setHasStarted(true);
    } catch (error) {
      console.error('Error starting Pomodoro:', error);
      alert('Failed to start Pomodoro session. Please try again.');
    }
  };

  const handlePomodoroClick = () => {
    if (!isPomodoro) {
      setShowPomodoroSettings(true);
    } else {
      endTimer(false, sessionNotes);
    }
  };

  const handlePresetSelect = async (sec) => {
    if (!selectedTopic && !hasShownTopicRemainder) {
      setShowTopicReminder(true);
      setHasShownTopicRemainder(true);
      return;
    }

    await startTimer(sec);
    setInitialTime(sec);
    setShowPresets(false);
    setIsEditing(false);
  };

  return (
    <div className="pb-16 min-h-screen flex items-center flex-col bg-black justify-center mt-[-20px] relative">
      <TimerBackground type={timerBackground?.type} src={timerBackground?.src} />
      <div className="w-full max-w-2xl px-6 z-[2] py-8">
        <div
          className="relative flex flex-col items-center rounded-3xl py-8 opacity-[1.0]"
        >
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

            <CustomTooltip title="Customize Your Study Sessions" alignment="bottom" >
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
            {selectedTopic && (
              <p className="mt-2" style={{ opacity: 0.8 }}>
                Studying: {selectedTopic.name}
              </p>
            )}
          </div>

          <div
            className="relative flex h-[100px] items-center justify-center sm:h-[180px] md:h-[200px]"
            onClick={handleTimerClickEvent}
          >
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
                <button
                  type="submit"
                  className="text-[50px] font-bold sm:text-[70px] md:text-[80px] xl:text-[100px]"
                  style={{ color: timerFontColor }}
                >
                  Press Enter to confirm
                </button>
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
                    <InlinePopup
                      isVisible={showTopicReminder}
                      onClose={() => setShowTopicReminder(false)}
                      duration={5000}
                      position="top"
                      className="w-40"
                      arrow="down"
                    >
                      <p>Track your topics here :)</p>
                      {topics.length === 0 && (
                        <div className="mt-2 flex flex-col items-center">
                          <AnalysisLink
                            href="/topics"
                            icon={IconArrowRight}
                            text="Add topics"
                            iconSize={16}
                            tooltipText="Create topics to track"
                          />
                          <span className="mt-1 text-xs" style={{ color: timerFontColor, opacity: 0.6 }}>Add some topics!</span>
                        </div>
                      )}
                    </InlinePopup>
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
                      }}                    >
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
                      title="Study Timers: Take a 5-minute break to refresh your mind"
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
        onClose={() => { setShowSummary(false); setCompletedTopic(null); setSessionNotes(''); }}
        duration={initialTime - remainingTime}
        topic={completedTopic}
        sessionId={lastSessionId}
        initialNotes={sessionNotes}
        onNotesSave={setSessionNotes}
      />

      <SessionNotesSidebar
        isOpen={showNotesSidebar}
        onClose={() => setShowNotesSidebar(false)}
        initialNotes={sessionNotes}
        onSave={handleNotesSave}
      />

      <SessionTodoSidebar
        isOpen={showTodoSidebar}
        onClose={() => setShowTodoSidebar(false)}
        initialTodos={sessionTodos}
        onChange={handleTodosChange}
      />

      <TimerCustomizationSidebar
        isOpen={showCustomizationSidebar}
        onClose={() => setShowCustomizationSidebar(false)}
      />
    </div>
  );
};

const SessionsPage = () => {
  const { user } = useAuth();
  const [initialDuration, setInitialDuration] = useState(null); // Changed from 25 to null
  const [selectedTopic, setSelectedTopic] = useState(null);

  // Handle navigation from schedules
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const duration = params.get('duration');
    const topicId = params.get('topicId');

    if (duration) {
      setInitialDuration(parseInt(duration) * 60); // Convert minutes to seconds
    }

    if (topicId && user) {
      // Fetch topic details from Supabase
      const fetchTopic = async () => {
        try {
          const { data, error } = await supabase
            .from('topics')
            .select('*')
            .eq('id', topicId)
            .eq('user_id', user.id)
            .single();

          if (error) throw error;
          setSelectedTopic(data);
        } catch (error) {
          console.error('Error fetching topic:', error);
        }
      };
      fetchTopic();
    }
  }, [user]);

  return (
    <main className="min-h-screen bg-main mainflex flex-col items-center justify-center p-0">
      {/* Main Timer Component (now contains the analytics link above the header)*/}
      <Timer
        initialDuration={initialDuration}
        initialTopic={selectedTopic}
      />
    </main>
  );
};

export default SessionsPage;