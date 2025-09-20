
'use client';
import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useSessionManager } from './useSessionManager';
import { parseSupabaseTimestamp } from '@/lib/utils/sessionUtils';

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

  useEffect(() => {
    let cancelled = false;

    const toSafeInt = (value, fallback = 0) => {
      if (value === null || value === undefined) return fallback;
      const num = Number(value);
      if (Number.isFinite(num)) return Math.max(0, Math.floor(num));
      const parsed = parseInt(value, 10);
      return Number.isFinite(parsed) ? Math.max(0, parsed) : fallback;
    };

    const toOptionalInt = (value) => {
      if (value === null || value === undefined) return null;
      return toSafeInt(value);
    };

    const resetState = () => {
      if (cancelled) return;
      setActiveSessionId(null);
      setSessionStartTime(null);
      setSelectedTopic(null);
      setIsBreak(false);
      setStoredStudyTime(null);
      setRemainingTime(0);
      setIsRunning(false);
      setPauseCount(0);
      setPausedSeconds(0);
      setLastPauseTime(null);
      setAddedTime(0);
      setAccumulatedTime(0);
      setBreakStartTime(null);
    };

    if (!user) {
      resetState();
      return () => {
        cancelled = true;
      };
    }

    const loadActiveSession = async () => {
      try {
        const { data, error } = await supabase
          .from('active_sessions')
          .select(`
            id,
            start_time,
            current_time,
            initial_time,
            is_running,
            is_break,
            stored_study_time,
            topic_id,
            topic_name,
            pause_count,
            paused_seconds,
            added_time,
            last_updated
          `)
          .eq('user_id', user.id)
          .order('id', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (cancelled) return;

        if (error) {
          if (error.code !== 'PGRST116') {
            console.error('Error loading active session:', error);
          }
          resetState();
          return;
        }

        if (!data) {
          resetState();
          return;
        }

        const startTime = parseSupabaseTimestamp(data.start_time);
        const lastUpdated = parseSupabaseTimestamp(data.last_updated ?? data.start_time);

        let remaining = toSafeInt(data.current_time);

        if (data.is_running && lastUpdated) {
          const elapsed = Math.floor((Date.now() - lastUpdated.getTime()) / 1000);
          if (elapsed > 0) {
            remaining = Math.max(0, remaining - elapsed);
          }
        }

        const addedTimeValue = toSafeInt(data.added_time);
        const initialTimeValue = toSafeInt(data.initial_time);
        const running = Boolean(data.is_running) && remaining > 0;
        const computedAccumulated = Math.max(0, initialTimeValue + addedTimeValue - remaining);

        setActiveSessionId(String(data.id));
        setSessionStartTime(startTime && !Number.isNaN(startTime.getTime()) ? startTime : null);
        if (data.topic_id || data.topic_name) {
          setSelectedTopic({
            id: data.topic_id,
            topic_id: data.topic_id,
            name: data.topic_name ?? '',
          });
        } else {
          setSelectedTopic(null);
        }
        setIsBreak(Boolean(data.is_break));
        setStoredStudyTime(toOptionalInt(data.stored_study_time));
        setRemainingTime(remaining);
        setIsRunning(running);
        setPauseCount(toSafeInt(data.pause_count));
        setPausedSeconds(toSafeInt(data.paused_seconds));
        setAddedTime(addedTimeValue);
        setAccumulatedTime(computedAccumulated);
        setLastPauseTime(!running && lastUpdated ? lastUpdated : null);
        setBreakStartTime(Boolean(data.is_break) && lastUpdated ? lastUpdated : null);
      } catch (err) {
        if (cancelled) return;
        console.error('Failed to restore active session:', err);
        resetState();
      }
    };

    loadActiveSession();

    return () => {
      cancelled = true;
    };
  }, [
    user,
    setActiveSessionId,
    setSessionStartTime,
    setSelectedTopic,
    setIsBreak,
    setStoredStudyTime,
    setRemainingTime,
    setIsRunning,
    setPauseCount,
    setPausedSeconds,
    setLastPauseTime,
    setAddedTime,
    setAccumulatedTime,
    setBreakStartTime,
  ]);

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

  const handleBreakEnd = useCallback(async (resumeOverride = null) => {
    if (!isBreak || isEndingBreakRef.current) {
      return;
    }

    isEndingBreakRef.current = true;

    const breakEndTime = new Date();
    const breakDuration = breakStartTime
      ? Math.floor((breakEndTime - breakStartTime) / 1000)
      : 0;

    try {
      const resumeTime = resumeOverride ?? (storedStudyTime !== null ? storedStudyTime : 0);
      const result = await updateSession(resumeTime, false);
      if (result) {
        setSessionStartTime(result.startTime);
        setRemainingTime(result.remainingTime);
        setIsRunning(true);
        setIsBreak(false);
        setBreakStartTime(null);
      }
      await addBreakTime(breakDuration);
      setStoredStudyTime(null);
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
    setStoredStudyTime,
    addBreakTime,
  ]);

  useEffect(() => {
    if (!isBreak) {
      isEndingBreakRef.current = false;
      return;
    }

    if (
      isBreak &&
      remainingTime === 0 &&
      !isRunning &&
      storedStudyTime !== null &&
      storedStudyTime > 0
    ) {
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
