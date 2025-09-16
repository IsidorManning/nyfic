
'use client';
import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../AuthContext';
import { supabase } from '../../supabaseClient';
import { useSessionManager } from './useSessionManager';
import { STILL_THERE_INTERVAL_HOURS, STILL_THERE_MAX_MISSES } from '../../utils/constants';

const SessionContext = createContext();

export const SessionProvider = ({ children }) => {
  const { user } = useAuth();
  const [breakStartTime, setBreakStartTime] = useState(null);
  const [showStillTherePrompt, setShowStillTherePrompt] = useState(false);
  const stillThereTimerRef = useRef(null);
  const stillThereMissesRef = useRef(0);
  const STILL_THERE_INTERVAL_MS = STILL_THERE_INTERVAL_HOURS * 60 * 60 * 1000;

  const {
    session: {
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
    },
    timer: {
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
      addTime,
    },
  } = useSessionManager(user);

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

  useEffect(() => {
    if (isRunning && !isBreak) {
      scheduleStillThereCheck();
    } else {
      if (stillThereTimerRef.current) {
        clearTimeout(stillThereTimerRef.current);
        stillThereTimerRef.current = null;
      }
    }
    return () => {
      if (stillThereTimerRef.current) clearTimeout(stillThereTimerRef.current);
    };
  }, [isRunning, isBreak, scheduleStillThereCheck]);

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

  const startTimer = async (initialTime, isBreakSession = false) => {
    if (isBreakSession) {
      setBreakStartTime(new Date());
      setStoredStudyTime(remainingTime);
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

  const endTimer = async (interrupted, notes = null) => {
    if (isBreak && breakStartTime) {
      const breakEnd = new Date();
      const breakDuration = Math.floor((breakEnd - breakStartTime) / 1000);
      if (breakDuration > 0) {
        await addBreakTime(breakDuration);
      }
    }

    const sessionData = await endTimerSession(interrupted, { pauseCount, pausedSeconds, addedTime }, notes);

    if (sessionData) {
      setRemainingTime(0);
      setIsRunning(false);
      setActiveSessionId(null);
      setSessionStartTime(null);
      setAccumulatedTime(0);
      setIsBreak(false);
      setSelectedTopic(null);
      setPauseCount(0);
      setPausedSeconds(0);
      setLastPauseTime(null);
      setAddedTime(0);
      document.title = 'Study Session';
    }
    return sessionData;
  };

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
    setBreakStartTime(new Date());

    await pauseTimer();
    await startTimer(5 * 60, true);
  };

  const handleBreakEnd = async () => {
    if (!isBreak) {
      return;
    }

    const breakEndTime = new Date();
    const breakDuration = breakStartTime
      ? Math.floor((breakEndTime - breakStartTime) / 1000)
      : 0;

    try {
      const resumeTime = storedStudyTime;
      const result = await updateSession(resumeTime, false);
      if (result) {
        setSessionStartTime(result.startTime);
        setRemainingTime(result.remainingTime);
        setIsRunning(true);
        setIsBreak(false);
      }
      await addBreakTime(breakDuration);
    } catch (err) {
      console.error('handleBreakEnd: Error in break end process:', err);
    }
  };

  return (
    <SessionContext.Provider
      value={{
        remainingTime,
        isRunning,
        accumulatedStudyTime: accumulatedTime,
        formatTime,
        startTimer,
        pauseTimer,
        resumeTimer,
        endTimer,
        isBreak,
        startBreak,
        handleBreakEnd,
        selectedTopic,
        setSelectedTopic,
        time: remainingTime,
        totalStudyTime: accumulatedTime,
        addTime,
        addStudyTime,
        addBreakTime,
        activeSessionId,
        setActiveSessionId,
        setSessionStartTime,
        setRemainingTime,
        setIsRunning,
        setIsBreak,
        setAddedTime,
        showStillTherePrompt,
        handleStillThereStay,
        handleStillThereTimeout,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
};

export const useSession = () => {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
};

export default useSession;
