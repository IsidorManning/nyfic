import { useState, useCallback } from 'react';
import { supabase } from '../supabaseClient';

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

export const usePomodoro = (user, activeSessionId, selectedTopic, isBreak) => {
  // State for tracking Pomodoro session status and configuration
  const [isPomodoro, setIsPomodoro] = useState(false);
  const [pomodoroCycle, setPomodoroCycle] = useState(0);
  const [pomodoroSettings, setPomodoroSettings] = useState({
    studyDuration: 25,    // 25 minutes 
    shortBreakDuration: 5, // 5 minutes 
    longBreakDuration: 15, // 15 minutes
    cycles: 4            // Number of complete Pomodoro cycles
  });

  // Default Pomodoro settings
  const defaultPomodoroSettings = {
    studyDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    cycles: 4
  };

  /**
   * Resets Pomodoro settings to default values
   */
  const resetPomodoroSettings = useCallback(() => {
    setPomodoroSettings(defaultPomodoroSettings);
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
   * 
   * This function:
   * 1. Initializes Pomodoro state
   * 2. Creates a new active session in the database
   * 3. Handles cleanup of any existing sessions
   * 
   * @param {Object} settings - Optional custom Pomodoro settings
   * @returns {Object|null} Session data if successful, null if failed
   */
  const startPomodoro = useCallback(async (settings = defaultPomodoroSettings) => {
    if (!user) return;

    setPomodoroSettings(settings);
    setIsPomodoro(true);
    setPomodoroCycle(0);
    
    const startTime = new Date();
    const formattedDate = startTime.toISOString().slice(0, 19).replace('T', ' ');
    
    try {
      // Validate and format topic ID if present
      let topicId = null;
      if (selectedTopic?.id) {
        const idStr = String(selectedTopic.id);
        // Check if it's a UUID
        const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        // Check if it's a numeric ID
        const numericPattern = /^\d+$/;
        
        if (uuidPattern.test(idStr) || numericPattern.test(idStr)) {
          topicId = idStr;
        } else {
          console.error('Invalid topic ID format:', idStr);
          throw new Error('Invalid topic ID format. Expected UUID or numeric ID.');
        }
      }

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
        .single();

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
   * 
   * This function:
   * 1. Increments the cycle counter
   * 2. Determines the next session type (study/break)
   * 3. Returns configuration for the next session
   * 
   * @returns {Object} Configuration for the next session
   */
  const handlePomodoroCycleEnd = useCallback(async () => {
    const nextCycle = pomodoroCycle + 1;
    setPomodoroCycle(nextCycle);

    if (nextCycle === pomodoroSettings.cycles) {
      setIsPomodoro(false);
      setPomodoroCycle(0);
      return { shouldEnd: true };
    }

    if (nextCycle % 2 === 1) {
      return { 
        shouldEnd: false,
        isBreak: true,
        duration: pomodoroSettings.shortBreakDuration * 60
      };
    } else if (nextCycle === 7) {
      return {
        shouldEnd: false,
        isBreak: true,
        duration: pomodoroSettings.longBreakDuration * 60
      };
    } else {
      return {
        shouldEnd: false,
        isBreak: false,
        duration: pomodoroSettings.studyDuration * 60
      };
    }
  }, [pomodoroCycle]);

  /**
   * Gets the current status of the Pomodoro session
   * 
   * This function:
   * 1. Calculates the current cycle and total cycles
   * 2. Determines if we're in a study or break session
   * 3. Calculates the duration of the next session
   * 
   * @returns {Object|null} Pomodoro status information or null if not in Pomodoro mode
   */
  const getPomodoroStatus = useCallback(() => {
    if (!isPomodoro) return null;

    const totalCycles = pomodoroSettings.cycles;
    const isStudy = !isBreak;
    const isLongBreak = isBreak && pomodoroCycle % 4 === 0;

    return {
      cycle: pomodoroCycle,
      totalCycles,
      isStudy,
      isLongBreak,
      nextDuration: isStudy 
        ? (pomodoroCycle % 4 === 0 ? pomodoroSettings.longBreakDuration * 60 : pomodoroSettings.shortBreakDuration * 60)
        : pomodoroSettings.studyDuration * 60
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