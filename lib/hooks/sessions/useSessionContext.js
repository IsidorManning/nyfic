
'use client';
import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useSessionManager } from './useSessionManager';

const supabase = createBrowserSupabase();
const SessionContext = createContext();

export const SessionProvider = ({ children }) => {
  const { user } = useAuth();
  const [breakStartTime, setBreakStartTime] = useState(null);
  const isEndingBreakRef = useRef(false);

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

  // inside SessionProvider (where you already have supabase & activeSessionId)
  const pingInFlightRef = useRef(false);
  const lastPingAtRef = useRef(0); // ms since epoch

  const recordPing = useCallback(async () => {
    if (!activeSessionId) return;
    const nowMs = Date.now();
    // Don’t ping more often than every 30s even if multiple events fire
    if (nowMs - lastPingAtRef.current < 30_000) return;
    if (pingInFlightRef.current) return;

    try {
      pingInFlightRef.current = true;
      // RPC beats row update: smaller, cleaner
      const { error } = await supabase.rpc('heartbeat_active_session', { p_id: activeSessionId });
      if (error) console.error('heartbeat error:', error);
      else lastPingAtRef.current = nowMs;
    } finally {
      pingInFlightRef.current = false;
    }
  }, [activeSessionId]);

  // Periodic heartbeat while running
  useEffect(() => {
    if (!isRunning || !activeSessionId) return;
    recordPing(); // immediate stamp
    const t = setInterval(recordPing, 75_000);
    return () => clearInterval(t);
  }, [isRunning, activeSessionId, recordPing]);

  // Visibility-based heartbeats
  useEffect(() => {
    const onVis = () => {
      if (!activeSessionId) return;
      recordPing();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [activeSessionId, recordPing]);

  // Network re-connect
  useEffect(() => {
    const onOnline = () => activeSessionId && recordPing();
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [activeSessionId, recordPing]);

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

  const handleBreakEnd = useCallback(async () => {
    if (!isBreak || isEndingBreakRef.current) {
      return;
    }

    isEndingBreakRef.current = true;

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
        setBreakStartTime(null);
      }
      await addBreakTime(breakDuration);
    } catch (err) {
      console.error('handleBreakEnd: Error in break end process:', err);
    } finally {
      isEndingBreakRef.current = false;
    }
  }, [
    isBreak,
    breakStartTime,
    storedStudyTime,
    updateSession,
    setSessionStartTime,
    setRemainingTime,
    setIsRunning,
    setIsBreak,
    setBreakStartTime,
    addBreakTime,
  ]);

  useEffect(() => {
    if (!isBreak) {
      isEndingBreakRef.current = false;
      return;
    }

    if (isBreak && remainingTime === 0 && !isRunning && storedStudyTime !== null) {
      handleBreakEnd();
    }
  }, [isBreak, remainingTime, isRunning, storedStudyTime, handleBreakEnd]);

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
