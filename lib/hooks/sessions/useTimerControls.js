import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * useTimerControls
 *
 * Handles local timer state and communicates changes via the provided
 * persistence callbacks. Accepts either a legacy `updateSessionFields`
 * function or an object with `updateSessionFields` and
 * `persistCurrentTime` methods for finer control over when writes occur.
 */
export const useTimerControls = (sessionPersistence) => {
  const { updateSessionFields, persistCurrentTime } =
    typeof sessionPersistence === 'function'
      ? { updateSessionFields: sessionPersistence }
      : sessionPersistence ?? {};
  // Timer state
  const [remainingTime, setRemainingTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [accumulatedTime, setAccumulatedTime] = useState(0);
  const [addedTime, setAddedTime] = useState(0);
  const [pauseCount, setPauseCount] = useState(0);
  const [pausedSeconds, setPausedSeconds] = useState(0);
  const [lastPauseTime, setLastPauseTime] = useState(null);
  const pauseStart = useRef(null);
  const remainingTimeRef = useRef(0);

  useEffect(() => {
    remainingTimeRef.current = remainingTime;
  }, [remainingTime]);

  const persistTimeUpdate = useCallback(
    async (time, fields = {}) => {
      if (persistCurrentTime) {
        await persistCurrentTime(time, fields);
        return;
      }

      if (!updateSessionFields) return;

      const payload = { ...fields };
      if (typeof time === 'number') {
        payload.current_time = time;
      }

      await updateSessionFields(payload);
    },
    [persistCurrentTime, updateSessionFields]
  );

  const pauseTimer = useCallback(async () => {
    if (!isRunning) return;
    const now = new Date();
    setIsRunning(false);
    const nextPauseCount = pauseCount + 1;
    setPauseCount(nextPauseCount);
    pauseStart.current = now;
    setLastPauseTime(now);
    await persistTimeUpdate(remainingTimeRef.current, {
      is_running: false,
      pause_count: nextPauseCount,
    });
  }, [isRunning, pauseCount, persistTimeUpdate]);

  const resumeTimer = useCallback(async () => {
    if (isRunning) return;
    const start = pauseStart.current || lastPauseTime;
    if (!start) return;
    const now = new Date();
    const diff = Math.floor((now - start) / 1000);
    pauseStart.current = null;
    setLastPauseTime(null);
    const nextPausedSeconds = pausedSeconds + diff;
    setPausedSeconds(nextPausedSeconds);
    setIsRunning(true);
    await persistTimeUpdate(remainingTimeRef.current, {
      is_running: true,
      paused_seconds: nextPausedSeconds,
    });
  }, [isRunning, pausedSeconds, lastPauseTime, persistTimeUpdate]);

  const addTime = useCallback(
    async (sec) => {
      if (sec <= 0) return;
      const nextRemainingTime = Math.max(0, remainingTimeRef.current + sec);
      const nextAddedTime = addedTime + sec;
      setRemainingTime(nextRemainingTime);
      remainingTimeRef.current = nextRemainingTime;
      setAddedTime(nextAddedTime);
      await persistTimeUpdate(nextRemainingTime, {
        added_time: nextAddedTime,
      });
    },
    [addedTime, persistTimeUpdate]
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
      let shouldComplete = false;
      setRemainingTime((t) => {
        if (t <= 1) {
          shouldComplete = true;
          remainingTimeRef.current = 0;
          return 0;
        }
        const next = t - 1;
        remainingTimeRef.current = next;
        return next;
      });

      if (shouldComplete) {
        clearInterval(id);
        setIsRunning(false);
        pauseStart.current = null;
        setLastPauseTime(null);
        persistTimeUpdate(0, { is_running: false }).catch((err) =>
          console.error('Failed to persist timer completion:', err)
        );
      }
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning, persistTimeUpdate]);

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