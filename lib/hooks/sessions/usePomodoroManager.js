import { useState, useCallback } from 'react';
import { validateTopicId } from '../../utils/sessionUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export const DEFAULT_POMODORO_SETTINGS = {
  studyDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  cycles: 4
};

const MINUTES_IN_SECONDS = 60;


const toNumberWithFallback = (value, fallback) => {
  if (value === '' || value === null || value === undefined) return fallback;

  const numericValue = Number(value);
  return Number.isFinite(numericValue) && numericValue >= 0
    ? numericValue
    : fallback;
};

const sanitizePomodoroSettings = (settings = DEFAULT_POMODORO_SETTINGS) => {
  const baseSettings = settings ?? DEFAULT_POMODORO_SETTINGS;

  const studyDuration = toNumberWithFallback(
    baseSettings.studyDuration,
    DEFAULT_POMODORO_SETTINGS.studyDuration
  );
  const shortBreakDuration = toNumberWithFallback(
    baseSettings.shortBreakDuration,
    DEFAULT_POMODORO_SETTINGS.shortBreakDuration
  );
  const longBreakDuration = toNumberWithFallback(
    baseSettings.longBreakDuration,
    DEFAULT_POMODORO_SETTINGS.longBreakDuration
  );
  const cyclesValue = toNumberWithFallback(
    baseSettings.cycles,
    DEFAULT_POMODORO_SETTINGS.cycles
  );

  return {
    studyDuration,
    shortBreakDuration,
    longBreakDuration,
    cycles: Math.max(1, Math.floor(cyclesValue))
  };
};

const minutesToSeconds = (minutes) =>
  Math.max(0, Math.round(toNumberWithFallback(minutes, 0) * MINUTES_IN_SECONDS));

/* 
 * usePomodoro Hook
 * 
 * This hook manages the Pomodoro technique functionality, including:
 * - Pomodoro session state (isPomodoro, cycle, settings)
 * - Starting and managing Pomodoro sessions
 * - Handling Pomodoro cycle transitions
 * - Providing Pomodoro status information
 * 
 * The Pomodoro technique consists of:
 * - 25-minute work sessions
 * - 5-minute short breaks
 * - 15-minute long breaks after 4 work sessions
 * - 4 cycles of this pattern
 */

export const usePomodoroManager = (user, activeSessionId, selectedTopic, isBreak) => {
  // State for tracking Pomodoro session status and configuration
  const [isPomodoro, setIsPomodoro] = useState(false);
  const [pomodoroCycle, setPomodoroCycle] = useState(0);
  const [pomodoroSettings, setPomodoroSettings] = useState(
    DEFAULT_POMODORO_SETTINGS
  );

  /**
   * Resets Pomodoro settings to default values
   */
  const resetPomodoroSettings = useCallback(() => {
    setPomodoroSettings(DEFAULT_POMODORO_SETTINGS);
  }, []);

  /**
   * Ends the Pomodoro session and cleans up
   */
  const endPomodoroTimer = useCallback(async () => {
    // Reset all Pomodoro state
    setIsPomodoro(false);
    setPomodoroCycle(0);
    resetPomodoroSettings();
  }, [resetPomodoroSettings]);

  /**
   * Starts a new Pomodoro session
   */
  const startPomodoro = useCallback(async (settings = DEFAULT_POMODORO_SETTINGS) => {
    if (!user) return;

    const normalizedSettings = sanitizePomodoroSettings(settings);
    const studyDurationSeconds = minutesToSeconds(
      normalizedSettings.studyDuration
    );

    setPomodoroSettings(normalizedSettings);
    setIsPomodoro(true);
    setPomodoroCycle(0);

    const startTime = new Date();
    const formattedDate = startTime.toISOString();

    try {
      const topicId = validateTopicId(selectedTopic?.topic_id);

      const sessionData = {
        user_id: user.id,
        start_time: formattedDate,
        initial_time: studyDurationSeconds,
        current_time: studyDurationSeconds,
        is_running: true,
        is_break: false,
        is_pomodoro: true,
        pomodoro_cycle: 0,
        last_updated: formattedDate,
        topic_id: topicId,
        topic_name: selectedTopic?.name,
        added_time: 0,
        pause_count: 0,
        paused_seconds: 0
      };

      // If we start a Pomodoro session while we have an active session going, we first delete
      // the active session.
      if (activeSessionId) {
        const { error: deleteError } = await supabase
          .from('active_sessions')
          .delete()
          .eq('id', activeSessionId);

        if (deleteError) throw deleteError;
      }

      const { data, error } = await supabase
        .from('active_sessions')
        .insert(sessionData)
        .select()
        .maybeSingle();

      if (error) throw error;

      return {
        id: data.id,
        startTime,
        remainingTime: studyDurationSeconds
      };
    } catch (err) {
      console.error('Error starting Pomodoro:', err);
      setIsPomodoro(false);
      return null;
    }
  },
    [user, activeSessionId, selectedTopic]
  );

  /**
   * Handles the end of a Pomodoro cycle
   */
  const handlePomodoroCycleEnd = useCallback(async () => {
    const normalizedSettings = sanitizePomodoroSettings(pomodoroSettings);
    const nextCycle = pomodoroCycle + 1;
    const isLongBreakNext = nextCycle % normalizedSettings.cycles === 0;

    // For long breaks we keep the current cycle so the UI shows the
    // completed cycle count. Otherwise increment the cycle counter.
    const updatedCycle = isLongBreakNext ? pomodoroCycle : nextCycle;
    setPomodoroCycle(updatedCycle);

    // Persist the updated cycle so state survives refreshes
    if (activeSessionId) {
      try {
        await supabase
          .from('active_sessions')
          .update({ pomodoro_cycle: updatedCycle })
          .eq('id', activeSessionId);
      } catch (err) {
        console.error('Error updating Pomodoro cycle:', err);
      }
    }

    const breakDurationMinutes = isLongBreakNext
      ? normalizedSettings.longBreakDuration
      : normalizedSettings.shortBreakDuration;

    return {
      shouldEnd: false,
      isBreak: true,
      duration: minutesToSeconds(breakDurationMinutes)
    };
  }, [pomodoroCycle, pomodoroSettings, activeSessionId]);

  /**
   * Gets the current status of the Pomodoro session
   */
  const getPomodoroStatus = useCallback(() => {
    if (!isPomodoro) return null;

    const normalizedSettings = sanitizePomodoroSettings(pomodoroSettings);
    const totalCycles = normalizedSettings.cycles;

    const isStudy = !isBreak;
    const isLongBreak = isBreak && (pomodoroCycle + 1) % normalizedSettings.cycles === 0;

    const nextCycle = pomodoroCycle + 1;
    const nextDurationMinutes = isStudy
      ? nextCycle % normalizedSettings.cycles === 0
        ? normalizedSettings.longBreakDuration
        : normalizedSettings.shortBreakDuration
      : normalizedSettings.studyDuration;

    return {
      cycle: pomodoroCycle,
      totalCycles,
      isStudy,
      isLongBreak,
      nextDuration: minutesToSeconds(nextDurationMinutes)
    };
  }, [isPomodoro, pomodoroSettings, isBreak, pomodoroCycle]);

  return {
    isPomodoro,
    setIsPomodoro,
    pomodoroCycle,
    setPomodoroCycle,
    pomodoroSettings,
    setPomodoroSettings,
    startPomodoro,
    handlePomodoroCycleEnd,
    getPomodoroStatus,
    endPomodoroTimer,
    resetPomodoroSettings
  };
}; 