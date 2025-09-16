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

    setPomodoroSettings(settings);
    setIsPomodoro(true);
    setPomodoroCycle(0);

    const startTime = new Date();
    const formattedDate = startTime.toISOString();

    try {
      const topicId = validateTopicId(selectedTopic?.id);

      const sessionData = {
        user_id: user.id,
        start_time: formattedDate,
        initial_time: settings.studyDuration,
        current_time: settings.studyDuration,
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
        remainingTime: settings.studyDuration
      };
    } catch (err) {
      console.error('Error starting Pomodoro:', err);
      setIsPomodoro(false);
      return null;
    }
  }, [user, activeSessionId, selectedTopic, pomodoroSettings]);

  /**
   * Handles the end of a Pomodoro cycle
   */
  const handlePomodoroCycleEnd = useCallback(async () => {
    const nextCycle = pomodoroCycle + 1;
    const isLongBreakNext = nextCycle % pomodoroSettings.cycles === 0;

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

    return {
      shouldEnd: false,
      isBreak: true,
      duration: isLongBreakNext
        ? pomodoroSettings.longBreakDuration
        : pomodoroSettings.shortBreakDuration
    };
  }, [pomodoroCycle, pomodoroSettings, activeSessionId]);

  /**
   * Gets the current status of the Pomodoro session
   */
  const getPomodoroStatus = useCallback(() => {
    if (!isPomodoro) return null;

    const totalCycles = pomodoroSettings.cycles;
    const isStudy = !isBreak;
    const isLongBreak =
      isBreak && (pomodoroCycle + 1) % pomodoroSettings.cycles === 0;

    const nextCycle = pomodoroCycle + 1;
    const nextDuration = isStudy
      ? nextCycle % pomodoroSettings.cycles === 0
        ? pomodoroSettings.longBreakDuration
        : pomodoroSettings.shortBreakDuration
      : pomodoroSettings.studyDuration;

    return {
      cycle: pomodoroCycle,
      totalCycles,
      isStudy,
      isLongBreak,
      nextDuration,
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