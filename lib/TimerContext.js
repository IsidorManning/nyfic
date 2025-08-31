'use client';
import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from './supabaseClient';
import { usePomodoro } from './hooks/usePomodoro';
import { useStudyTimer } from './hooks/useStudyTimer';
import { parseSupabaseTimestamp } from './utils/sessionUtils';
import InlinePopup from '@/components/InlinePopup';
import { STILL_THERE_INTERVAL_HOURS, STILL_THERE_MAX_MISSES } from './utils/constants';
/**
 * TimerContext
 * 
 * This context provides a centralized state management for the study timer functionality.
 * It combines and coordinates three main hooks:
 * 1. useStudySession - Manages study session state and persistence
 * 2. useTimerState - Handles timer state and formatting
 * 3. usePomodoro - Manages Pomodoro technique functionality
 * 
 * The context provides a unified interface for:
 * - Starting/stopping study sessions
 * - Managing breaks
 * - Handling Pomodoro sessions
 * - Tracking study time
 * - Persisting session state
 */

const TimerContext = createContext();

export const TimerProvider = ({ children }) => {
  const { user } = useAuth();
  const [breakStartTime, setBreakStartTime] = useState(null)
  const [timerBackground, setTimerBackgroundState] = useState(null);
  const [timerFontColor, setTimerFontColorState] = useState('#FFFFFF');
  const [timerBgColor, setTimerBgColorState] = useState('');
  const [timerBgOpacity, setTimerBgOpacityState] = useState(1);
  const [timerBgRadius, setTimerBgRadiusState] = useState(0);
  const [timerBgEnabled, setTimerBgEnabledState] = useState(true);
  const [showStillTherePrompt, setShowStillTherePrompt] = useState(false);
  const stillThereTimerRef = useRef(null);
  const stillThereMissesRef = useRef(0);
  const STILL_THERE_INTERVAL_MS = STILL_THERE_INTERVAL_HOURS * 60 * 60 * 1000;

  // Study session state and management
  const {
    activeSessionId,
    setActiveSessionId,
    sessionStartTime,
    setSessionStartTime,
    selectedTopic,
    setSelectedTopic,
    isBreak,
    setIsBreak,
    storedStudyTime,
    setStoredStudyTime,
    startSession,
    updateSession,
    addStudyTime,
    addBreakTime,
    endTimer: endTimerSession,
    remainingTime,
    setRemainingTime,
    isRunning,
    setIsRunning,
    accumulatedTime,
    setAccumulatedTime,
    pauseTimer,
    resumeTimer,
    formatTime,
    pauseCount,
    setPauseCount,
    pausedSeconds,
    setPausedSeconds,
    lastPauseTime,
    setLastPauseTime,
    addedTime,
    setAddedTime,
    addTime
  } = useStudyTimer(user);

  const recordPing = useCallback(async () => {
    if (!activeSessionId) return;
    const { error } = await supabase
      .from('active_sessions')
      .update({ last_ping_at: new Date().toISOString() })
      .eq('id', activeSessionId);
    if (error) {
      console.error('Error updating last_ping_at:', error);
    }
  }, [activeSessionId]);

  const scheduleStillThereCheck = useCallback(() => {
    if (stillThereTimerRef.current) clearTimeout(stillThereTimerRef.current);
    stillThereTimerRef.current = setTimeout(async () => {
      await recordPing();
      setShowStillTherePrompt(true);
    }, STILL_THERE_INTERVAL_MS);
  }, [STILL_THERE_INTERVAL_MS, recordPing]);


  // Pomodoro state and management
  const {
    isPomodoro,
    setIsPomodoro,
    pomodoroCycle,
    setPomodoroCycle,
    pomodoroSettings,
    setPomodoroSettings,
    startPomodoro,
    handlePomodoroCycleEnd,
    getPomodoroStatus,
    endPomodoroTimer
  } = usePomodoro(user, activeSessionId, selectedTopic, isBreak);

  // Load timer customization settings
  const updateSessionSettings = async (updates) => {
    if (!user) return;
    await supabase
      .from('session_settings')
      .upsert({ user_id: user.id, ...updates }, { onConflict: 'user_id' });
  };

  const setTimerBackground = async (bg) => {
    setTimerBackgroundState(bg);
    await updateSessionSettings({
      background_type: bg?.type ?? null,
      background_src: bg?.src ?? null,
    });
  };

  const setTimerFontColor = async (color, persist = false) => {
    setTimerFontColorState(color);
    if (persist) {
      await updateSessionSettings({ timer_font_color: color });
    }
  };

  const setTimerBgColor = async (color) => {
    setTimerBgColorState(color);
    await updateSessionSettings({ timer_bg_color: color });
  };

  const setTimerBgOpacity = async (opacity) => {
    setTimerBgOpacityState(opacity);
    await updateSessionSettings({ timer_bg_opacity: opacity });
  };

  const setTimerBgRadius = async (radius) => {
    setTimerBgRadiusState(radius);
    await updateSessionSettings({ timer_bg_radius: radius });
  };

  const setTimerBgEnabled = async (enabled) => {
    setTimerBgEnabledState(enabled);
    await updateSessionSettings({ timer_bg_enabled: enabled });
  };

  const resetTimerCustomization = async () => {
    setTimerBackgroundState(null);
    setTimerFontColorState('#FFFFFF');
    setTimerBgColorState('');
    setTimerBgOpacityState(1);
    setTimerBgRadiusState(0);
    setTimerBgEnabledState(false);
    await updateSessionSettings({
      background_type: null,
      background_src: null,
      timer_font_color: '#FFFFFF',
      timer_bg_color: null,
      timer_bg_opacity: 1,
      timer_bg_radius: 0,
      timer_bg_enabled: false,
    });
  };

  useEffect(() => {
    const loadSettings = async () => {
      if (!user) return;
      const { data } = await supabase
        .from('session_settings')
        .select('background_type, background_src, timer_font_color, timer_bg_color, timer_bg_opacity, timer_bg_radius, timer_bg_enabled')
        .eq('user_id', user.id)
        .maybeSingle();
      if (data) {
        if (data.background_type && data.background_src) {
          setTimerBackgroundState({ type: data.background_type, src: data.background_src });
        }
        if (data.timer_font_color) setTimerFontColorState(data.timer_font_color);
        if (data.timer_bg_color) setTimerBgColorState(data.timer_bg_color);
        if (data.timer_bg_opacity !== null) setTimerBgOpacityState(data.timer_bg_opacity);
        if (data.timer_bg_radius !== null) setTimerBgRadiusState(data.timer_bg_radius);
        if (data.timer_bg_enabled !== null) setTimerBgEnabledState(data.timer_bg_enabled);
      }
    };
    loadSettings();
  }, [user]);

  /**
   * Loads the active session on component mount
   * 
   * This effect:
   * 1. Fetches any existing active sessions for the user
   * 2. Cleans up old sessions
   * 3. Restores the most recent session state
   * 4. Loads associated topic data
   * 5. Calculates accumulated time for running sessions
   */
  useEffect(() => {
    const loadActiveSession = async () => {
      if (!user) {
        return;
      }

      try {
        const { data: sessions, error: fetchError } = await supabase
          .from('active_sessions')
          .select('*')
          .eq('user_id', user.id)
          .order('start_time', { ascending: false });

        if (fetchError) {
          console.error('Error fetching active sessions:', fetchError);
          throw fetchError;
        }


        if (sessions && sessions.length > 0) {
          const mostRecentSession = sessions[0];
          const oldSessions = sessions.slice(1);

          if (oldSessions.length > 0) {
            const { error: deleteError } = await supabase
              .from('active_sessions')
              .delete()
              .in('id', oldSessions.map(s => s.id));

            if (deleteError) {
              console.error('Error deleting old sessions:', deleteError);
            }
          }

          setActiveSessionId(mostRecentSession.id);
          setRemainingTime(mostRecentSession.current_time);
          setIsRunning(mostRecentSession.is_running);
          setIsBreak(mostRecentSession.is_break);
          setStoredStudyTime(mostRecentSession.stored_study_time);

          // stored times are in "YYYY-MM-DD HH:MM:SS" UTC format; convert properly
          setSessionStartTime(parseSupabaseTimestamp(mostRecentSession.start_time));
          setAddedTime(mostRecentSession.added_time || 0);

          setPauseCount(mostRecentSession.pause_count || 0);
          setPausedSeconds(mostRecentSession.paused_seconds || 0);
          if (!mostRecentSession.is_running && mostRecentSession.last_updated) {
            setLastPauseTime(parseSupabaseTimestamp(mostRecentSession.last_updated));
          }

          if (mostRecentSession.is_pomodoro) {
            setIsPomodoro(true);
            setPomodoroCycle(mostRecentSession.pomodoro_cycle || 0);
          }

          if (mostRecentSession.topic_id) {
            const { data: topicData, error: topicError } = await supabase
              .from('topics')
              .select('*')
              .eq('topic_id', mostRecentSession.topic_id)
              .maybeSingle();

            if (topicError) {
              console.error('Error fetching topic:', topicError);
            } else if (topicData) {
              setSelectedTopic(topicData);
            }
          }

          if (mostRecentSession.is_running) {
            // ensure correct timezone handling for stored UTC timestamps
            const startTime = parseSupabaseTimestamp(mostRecentSession.start_time);
            const now = new Date();
            const elapsed = Math.floor((now - startTime) / 1000);
            setAccumulatedTime(elapsed);
          }
        }
      } catch (error) {
        console.error('Error loading active session:', error);
        if (error.message) console.error('Error message:', error.message);
        if (error.code) console.error('Error code:', error.code);
        if (error.details) console.error('Error details:', error.details);
      }
    };

    loadActiveSession();
  }, [user]);

  useEffect(() => {
    if (isRunning && !isBreak) {
      scheduleStillThereCheck();
    } else {
      if (stillThereTimerRef.current) {
        clearTimeout(stillThereTimerRef.current);
        stillThereTimerRef.current = null;
      }
      stillThereMissesRef.current = 0;
    }
    return () => {
      if (stillThereTimerRef.current) {
        clearTimeout(stillThereTimerRef.current);
        stillThereTimerRef.current = null;
      }
    };
  }, [isRunning, isBreak, scheduleStillThereCheck]);

  /**
   * Starts a new timer session
   * 
   * @param {number} initialTime - Initial time in seconds
   * @param {boolean} isBreakSession - Whether this is a break session
   */
  const startTimer = async (initialTime, isBreakSession = false) => {
    if (isBreakSession) {
      setBreakStartTime(new Date());
      if (isPomodoro) {
        // If the previous study session just finished (remainingTime === 0),
        // store a full study duration for the next cycle. Otherwise we're
        // pausing mid-cycle and should resume with the remaining time.
        const nextStudy = remainingTime === 0
          ? pomodoroSettings.studyDuration
          : remainingTime;
        setStoredStudyTime(nextStudy);
      } else {
        setStoredStudyTime(remainingTime);
      }
    }

    if (!isBreak && !isRunning && pauseCount > 0 && !isBreakSession) {
      await resumeTimer();
    } else {
      const result = activeSessionId
        ? await updateSession(initialTime, isBreakSession)
        : await startSession(initialTime, isBreakSession);

      if (result) {
        setSessionStartTime(result.startTime);
        setRemainingTime(result.remainingTime);
        setIsRunning(true);
        setIsBreak(isBreakSession);
        if (isBreakSession) {
          setBreakStartTime(new Date());
        } else {
          setBreakStartTime(null);
        }
        if (!activeSessionId) setActiveSessionId(result.id);
        setAddedTime(0);
      }
    }
  };

  /**
   * Starts a new Pomodoro session and initializes timer state
   *
   * @param {Object} settings - Pomodoro configuration in seconds
   * @returns {Object|null} Session data if successful, null otherwise
   */
  const startPomodoroSession = async (settings) => {
    const result = await startPomodoro(settings);
    if (result) {
      setActiveSessionId(result.id);
      setSessionStartTime(result.startTime);
      setRemainingTime(result.remainingTime);
      setIsRunning(true);
      setIsBreak(false);
      setAddedTime(0);
    }
    return result;
  };

  /**
   * Handles the end of a timer session
   * 
   * @param {boolean} interrupted - Whether the session was interrupted
   */
  const endTimer = async (interrupted, notes = null) => {
    if (isBreak && breakStartTime) {
      const breakEnd = new Date();
      const breakDuration = Math.floor((breakEnd - breakStartTime) / 1000);
      if (breakDuration > 0) {
        await addBreakTime(breakDuration);
      }
    }

    // First end the study session to record the data
    const sessionData = await endTimerSession(interrupted, {
      pauseCount,
      pausedSeconds,
      addedTime,
      isPomodoro,
    }, notes);

    if (sessionData) {
      // Then clean up Pomodoro state if it was a Pomodoro session
      if (isPomodoro) {
        await endPomodoroTimer();
      }

      // Finally reset all state
      setRemainingTime(0);
      setIsRunning(false);
      setActiveSessionId(null);
      setSessionStartTime(null);
      setAccumulatedTime(0);
      setIsBreak(false);
      setIsPomodoro(false);
      setPomodoroCycle(0);
      setSelectedTopic(null);
      setPauseCount(0);
      setPausedSeconds(0);
      setLastPauseTime(null);
      setAddedTime(0);
      document.title = 'Study Session';
    }
    return sessionData;
  };

  const handleStillThereStay = () => {
    setShowStillTherePrompt(false);
    stillThereMissesRef.current = 0;
    scheduleStillThereCheck();
  };

  const handleStillThereTimeout = async () => {
    setShowStillTherePrompt(false);
    stillThereMissesRef.current += 1;
    if (stillThereMissesRef.current >= STILL_THERE_MAX_MISSES) {
      await endTimer(true);
    } else {
      scheduleStillThereCheck();
    }
  };

  /**
   * Handles the end of a break session
   * 
   * This function:
   * 1. Updates the break duration in the database
   * 2. Deletes the break session
   * 3. Restores the previous study session if it exists
   */
  const handleBreakEnd = async () => {
    if (!isBreak) {
      return;
    }

    const breakEndTime = new Date();
    const breakDuration = breakStartTime
      ? Math.floor((breakEndTime - breakStartTime) / 1000)
      : 0;

    try {
      const resumeTime = isPomodoro
        ? (storedStudyTime || pomodoroSettings.studyDuration)
        : storedStudyTime;
      const wasLongBreak =
        isPomodoro &&
        ((pomodoroCycle + 1) % pomodoroSettings.cycles === 0) &&
        isBreak;
      const result = await updateSession(resumeTime, false);
      if (result) {
        setSessionStartTime(result.startTime);
        setRemainingTime(result.remainingTime);
        setIsRunning(true)
        setIsBreak(false);
        if (wasLongBreak) {
          setPomodoroCycle(0);
          if (activeSessionId) {
            await supabase
              .from('active_sessions')
              .update({ pomodoro_cycle: 0 })
              .eq('id', activeSessionId);
          }
        }
      }
      await addBreakTime(breakDuration);
    } catch (err) {
      console.error('handleBreakEnd: Error in break end process:', err);
    }
  };

  /**
   * Starts a break session
   * 
   * This function:
   * 1. Stores the current study time
   * 2. Pauses the current timer
   * 3. Starts a new break session
   */
  const startBreak = async () => {
    if (!isRunning || isBreak) return;

    setStoredStudyTime(remainingTime);
    if (activeSessionId) {
      try {
        await supabase
          .from('active_sessions')
          .update({ stored_study_time: remainingTime })
          .eq('id', activeSessionId);
      } catch (err) {
        console.error('Error saving stored study time:', err);
      }
    }
    setBreakStartTime(new Date())

    await pauseTimer();
    await startTimer(5 * 60, true);
  };

  /**
   * Updates the document title based on timer state
   * 
   * This effect:
   * 1. Shows remaining time in the title
   * 2. Indicates whether it's a study session or break
   * 3. Shows Pomodoro cycle information if in Pomodoro mode
   */
  useEffect(() => {
    if (remainingTime > 0) {
      const formattedTime = formatTime(remainingTime).replace(/\s+/g, '');
      if (isPomodoro) {
        const status = getPomodoroStatus();
        document.title = `${formattedTime} - Pomodoro ${status?.cycle + 1}/${status?.totalCycles}`;
      } else {
        document.title = `${formattedTime} - ${isBreak ? 'Break' : 'Study Session'}`;
      }
    } else {
      if (isPomodoro) {
        const status = getPomodoroStatus();
        document.title = `Pomodoro ${status?.cycle + 1}/${status?.totalCycles}`;
      } else {
        document.title = isBreak ? 'Break' : 'Study Session';
      }
    }
  }, [remainingTime, isBreak, isPomodoro, formatTime, getPomodoroStatus]);

  return (
    <TimerContext.Provider value={{
      remainingTime,
      isRunning,
      accumulatedStudyTime: accumulatedTime,
      formatTime,
      startTimer,
      pauseTimer,
      resumeTimer,
      endTimer,
      stopTimer: () => endTimer(true),
      isBreak,
      startBreak,
      handleBreakEnd,
      isPomodoro,
      startPomodoro: startPomodoroSession,
      handlePomodoroCycleEnd,
      getPomodoroStatus,
      selectedTopic,
      setSelectedTopic,
      pomodoroSettings,
      setPomodoroSettings,
      time: remainingTime,
      totalStudyTime: accumulatedTime,
      addTime,
      addStudyTime,
      addBreakTime,
      activeSessionId,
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
    }}>
      {children}
      <InlinePopup
        isOpen={showStillTherePrompt}
        onClose={handleStillThereTimeout}
        duration={20000}
      >
        <p className="mb-4">Are you still there?</p>
        <div className="flex justify-end">
          <button
            className="px-4 py-2 bg-primary rounded border border-theme"
            onClick={handleStillThereStay}
          >
            Yes
          </button>
        </div>
      </InlinePopup>
    </TimerContext.Provider>
  );
};

/**
 * Custom hook to use the TimerContext
 * 
 * @returns {Object} Timer context value
 * @throws {Error} If used outside of TimerProvider
 */
export function useTimerContext() {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error('useTimerContext must be used within a TimerProvider');
  }
  return context;
}