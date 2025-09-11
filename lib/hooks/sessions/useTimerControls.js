import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * useTimerControls
 *
 * Handles local timer state and communicates changes via the provided
 * `updateSessionFields` callback which should persist updates.
 */
export const useTimerControls = (updateSessionFields) => {
  // Timer state
  const [remainingTime, setRemainingTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [accumulatedTime, setAccumulatedTime] = useState(0);
  const [addedTime, setAddedTime] = useState(0);
  const [pauseCount, setPauseCount] = useState(0);
  const [pausedSeconds, setPausedSeconds] = useState(0);
  const [lastPauseTime, setLastPauseTime] = useState(null);
  const pauseStart = useRef(null);

  const pauseTimer = useCallback(async () => {
    if (!isRunning) return;
    const now = new Date();
    setIsRunning(false);
    setPauseCount((c) => c + 1);
    pauseStart.current = now;
    setLastPauseTime(now);
    if (updateSessionFields) {
      await updateSessionFields({
        is_running: false,
        pause_count: pauseCount + 1,
      });
    }
  }, [isRunning, pauseCount, updateSessionFields]);

  const resumeTimer = useCallback(async () => {
    if (isRunning) return;
    const start = pauseStart.current || lastPauseTime;
    if (!start) return;
    const now = new Date();
    const diff = Math.floor((now - start) / 1000);
    pauseStart.current = null;
    setLastPauseTime(null);
    setPausedSeconds((s) => s + diff);
    setIsRunning(true);
    if (updateSessionFields) {
      await updateSessionFields({
        is_running: true,
        paused_seconds: pausedSeconds + diff,
      });
    }
  }, [isRunning, pausedSeconds, lastPauseTime, updateSessionFields]);

  const addTime = useCallback(
    async (sec) => {
      if (sec <= 0) return;
      setRemainingTime((t) => t + sec);
      setAddedTime((t) => t + sec);
      if (updateSessionFields) {
        await updateSessionFields({
          current_time: remainingTime + sec,
          added_time: addedTime + sec,
        });
      }
    },
    [remainingTime, addedTime, updateSessionFields]
  );

  const formatTime = useCallback((sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}:${m.toString().padStart(2, '0')}:${s
      .toString()
      .padStart(2, '0')}`;
  }, []);

  useEffect(() => {
    if (!isRunning && lastPauseTime && !pauseStart.current) {
      pauseStart.current = new Date(lastPauseTime);
    }
  }, [lastPauseTime, isRunning]);

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      setRemainingTime((t) => {
        if (t <= 1) {
          clearInterval(id);
          if (updateSessionFields) {
            updateSessionFields({ current_time: 0, is_running: false });
          }
          setIsRunning(false);
          return 0;
        }
        const next = t - 1;
        if (updateSessionFields) {
          updateSessionFields({ current_time: next });
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning, updateSessionFields]);

  return {
    remainingTime,
    setRemainingTime,
    isRunning,
    setIsRunning,
    accumulatedTime,
    setAccumulatedTime,
    pauseTimer,
    resumeTimer,
    addTime,
    formatTime,
    pauseCount,
    setPauseCount,
    pausedSeconds,
    setPausedSeconds,
    lastPauseTime,
    setLastPauseTime,
    addedTime,
    setAddedTime,
  };
};

export default useTimerControls;