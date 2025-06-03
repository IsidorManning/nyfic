'use client';
import React, { createContext, useContext, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from './supabaseClient';
import { usePomodoro } from './hooks/usePomodoro';
import { useStudySession } from './hooks/useStudySession';
import { useTimerState } from './hooks/useTimer';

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
    endSession
  } = useStudySession(user);

  // Timer state and formatting
  const {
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
    pausedSeconds,
    addedTime,
    setAddedTime,
    addTime
  } = useTimerState(activeSessionId);

  // Pomodoro state and management
  const {
    isPomodoro,
    setIsPomodoro,
    setPomodoroCycle,
    pomodoroSettings,
    setPomodoroSettings,
    startPomodoro,
    getPomodoroStatus,
    endPomodoroTimer
  } = usePomodoro(user, activeSessionId, selectedTopic, isBreak);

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
        console.log('No user found, skipping active session load');
        return;
      }

      try {
        console.log('Attempting to load active session for user:', user.id);
        
        const { data: sessions, error: fetchError } = await supabase
          .from('active_sessions')
          .select('*')
          .eq('user_id', user.id)
          .order('start_time', { ascending: false });

        if (fetchError) {
          console.error('Error fetching active sessions:', fetchError);
          throw fetchError;
        }

        console.log('Found active sessions:', sessions);

        if (sessions && sessions.length > 0) {
          const mostRecentSession = sessions[0];
          const oldSessions = sessions.slice(1);

          if (oldSessions.length > 0) {
            console.log('Cleaning up old active sessions:', oldSessions);
            const { error: deleteError } = await supabase
              .from('active_sessions')
              .delete()
              .in('id', oldSessions.map(s => s.id));

            if (deleteError) {
              console.error('Error deleting old sessions:', deleteError);
            }
          }

          console.log('Restoring most recent active session:', mostRecentSession);
          setActiveSessionId(mostRecentSession.id);
          setRemainingTime(mostRecentSession.current_time);
          setIsRunning(mostRecentSession.is_running);
          setIsBreak(mostRecentSession.is_break);
          setStoredStudyTime(mostRecentSession.stored_study_time);
          setSessionStartTime(new Date(mostRecentSession.start_time));
          setAddedTime(mostRecentSession.added_time || 0);
          
          if (mostRecentSession.is_pomodoro) {
            setIsPomodoro(true);
            setPomodoroCycle(mostRecentSession.pomodoro_cycle || 0);
          }

          if (mostRecentSession.topic_id) {
            console.log('Fetching topic data for ID:', mostRecentSession.topic_id);
            const { data: topicData, error: topicError } = await supabase
              .from('topics')
              .select('*')
              .eq('topic_id', mostRecentSession.topic_id)
              .maybeSingle();

            if (topicError) {
              console.error('Error fetching topic:', topicError);
            } else if (topicData) {
              console.log('Topic data found:', topicData);
              setSelectedTopic(topicData);
            } else {
              console.log('No topic data found for ID:', mostRecentSession.topic_id);
            }
          }

          if (mostRecentSession.is_running) {
            const startTime = new Date(mostRecentSession.start_time);
            const now = new Date();
            const elapsed = Math.floor((now - startTime) / 1000);
            setAccumulatedTime(elapsed);
            console.log('Calculated accumulated time:', elapsed);
          }
        } else {
          console.log('No active sessions found');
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

  /**
   * Starts a new timer session
   * 
   * @param {number} initialTime - Initial time in seconds
   * @param {boolean} isBreakSession - Whether this is a break session
   */
  const startTimer = async ( initialTime,  isBreakSession = false) => {
    if (!isBreak && !isRunning && pauseCount > 0) {
      resumeTimer()
    } 
    else {
      const result = await startSession(initialTime,  isBreakSession);
      if (result) {
        setSessionStartTime(result.startTime);
        setRemainingTime(result.remainingTime);
        setIsRunning(true);
        setIsBreak(isBreakSession);
        setActiveSessionId(result.id);
        setAddedTime(0);
      }
    }
  };

  /**
   * Handles the end of a timer session
   * 
   * @param {boolean} interrupted - Whether the session was interrupted
   */
  const handleTimerEnd = async (interrupted) => {
    // First end the study session to record the data
    const success = await endSession(interrupted, {
      pauseCount,
      pausedSeconds,
      addedTime
    });
    
    if (success) {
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
      document.title = 'Study Session';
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
      console.log('handleBreakEnd: Not in break mode, returning early');
      return;
    }

    console.log('handleBreakEnd: Starting break end process');
    const endedAt = new Date();
    const breakDuration = Math.floor((endedAt - sessionStartTime) / 1000);
    console.log('handleBreakEnd: Calculated break duration:', breakDuration, 'seconds');

    try {
      console.log('handleBreakEnd: Fetching current break time for session:', activeSessionId);
      // First get the current break time

      const { data: currentSession, error: fetchError } = await supabase
        .from('active_sessions')
        .select('*')
        .eq('id', activeSessionId)
        .maybeSingle();

      if (fetchError) {
        console.error('handleBreakEnd: Error fetching current break time:', fetchError);
        throw fetchError;
      }

      console.log('handleBreakEnd: Current session break time data:', currentSession?.break_time);

      // Calculate new total break time
      const currentBreakTime = currentSession?.break_time || 0;
      const newBreakTime = currentBreakTime + breakDuration;
      console.log('handleBreakEnd: Updating break time from', currentBreakTime, 'to', newBreakTime);

      // Update with accumulated break time
      console.log('handleBreakEnd: Updating database with new break time');
      const { data: updatedSession, error: updateError } = await supabase
        .from('active_sessions')
        .update({
          break_time: newBreakTime
        })
        .eq('id', activeSessionId)
        .select()
        .mayebeSingle();

      if (updateError) {
        console.error('handleBreakEnd: Error updating break time:', updateError);
        throw updateError;
      }

      console.log('handleBreakEnd: Successfully updated break time, updated record:', updatedSession);

      console.log('handleBreakEnd: Deleting break session');
      const { error: deleteError } = await supabase
        .from('active_sessions')
        .delete()
        .eq('id', activeSessionId);

      if (deleteError) {
        console.error('handleBreakEnd: Error deleting active session:', deleteError);
        throw deleteError;
      }

      if (storedStudyTime) {
        console.log('handleBreakEnd: Restoring study session with time:', storedStudyTime);
        await startTimer(storedStudyTime, false);
        setStoredStudyTime(null);
      }
    } catch (err) {
      console.error('handleBreakEnd: Error in break end process:', err);
      if (storedStudyTime) {
        console.log('handleBreakEnd: Attempting to restore study session after error');
        await startTimer(storedStudyTime, false);
        setStoredStudyTime(null);
      }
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
        document.title = `${formattedTime} - Pomodoro ${status?.cycle}/${status?.totalCycles}`;
      } else {
        document.title = `${formattedTime} - ${isBreak ? 'Break' : 'Study Session'}`;
      }
    } else {
      if (isPomodoro) {
        const status = getPomodoroStatus();
        document.title = `Pomodoro ${status?.cycle}/${status?.totalCycles}`;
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
      handleTimerEnd,
      stopTimer: () => handleTimerEnd(true),
      isBreak,
      startBreak,
      handleBreakEnd,
      isPomodoro,
      startPomodoro,
      getPomodoroStatus,
      selectedTopic,
      setSelectedTopic,
      pomodoroSettings,
      setPomodoroSettings,
      time: remainingTime,
      totalStudyTime: accumulatedTime,
      addTime
    }}>
      {children}
    </TimerContext.Provider>
  );
};

/**
 * Custom hook to use the TimerContext
 * 
 * @returns {Object} Timer context value
 * @throws {Error} If used outside of TimerProvider
 */
export function useTimer() {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error('useTimer must be used within a TimerProvider');
  }
  return context;
} 