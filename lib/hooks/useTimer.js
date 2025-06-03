import { useState, useCallback, useEffect } from 'react';
import { supabase } from '../supabaseClient';

/**
 * useTimerState Hook
 * 
 * This hook manages the timer state and functionality, including:
 * - Remaining time tracking
 * - Timer running state
 * - Accumulated time calculation
 * - Timer pause/resume functionality
 * - Time formatting
 * - Pause statistics tracking
 * - Added time tracking
 * 
 * The hook provides:
 * - Real-time timer updates
 * - Database synchronization
 * - Time formatting utilities
 * - Timer control functions
 */

export const useTimerState = (activeSessionId) => {
  // Core timer state
  const [remainingTime, setRemainingTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [accumulatedTime, setAccumulatedTime] = useState(0);
  
  // Pause tracking state
  const [pauseCount, setPauseCount] = useState(0);
  const [pausedSeconds, setPausedSeconds] = useState(0);
  const [lastPauseTime, setLastPauseTime] = useState(null);
  
  // Added time tracking
  const [addedTime, setAddedTime] = useState(0);

  /**
   * Pauses the timer
   * 
   * This function:
   * 1. Updates local running state
   * 2. Updates database to reflect paused state
   * 3. Records the last update time
   * 4. Increments pause count
   * 5. Records pause start time
   */
  const pauseTimer = useCallback(async () => {
    if (!activeSessionId) {
      console.log('pauseTimer: No activeSessionId, returning early');
      return;
    }

    console.log('pauseTimer: Starting pause with current state:', {
      pauseCount,
      pausedSeconds,
      isRunning,
      activeSessionId
    });

    setIsRunning(false);

    setPauseCount(prev => {
      console.log('pauseTimer: Updating pauseCount from', prev, 'to', prev + 1);
      return prev + 1;
    });
    setLastPauseTime(new Date());
    
    try {
      const formattedDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
      const newPauseCount = pauseCount + 1;
      
      console.log('pauseTimer: Updating database with:', {
        is_running: false,
        last_updated: formattedDate,
        pause_count: newPauseCount,
        paused_seconds: pausedSeconds
      });

      const { data, error } = await supabase
        .from('active_sessions')
        .update({
          is_running: false,
          last_updated: formattedDate,
          pause_count: newPauseCount,
          paused_seconds: pausedSeconds
        })
        .eq('id', activeSessionId)
        .select()
        .single();

      if (error) {
        console.error('pauseTimer: Database update error:', error);
        throw error;
      }

      console.log('pauseTimer: Database update successful, updated record:', data);
    } catch (err) {
      console.error('pauseTimer: Error in pause operation:', err);
    }
  }, [activeSessionId, pauseCount, pausedSeconds]);

  /**
   * Resumes the timer
   * 
   * This function:
   * 1. Updates local running state
   * 2. Updates database to reflect running state
   * 3. Records the last update time
   * 4. Calculates and updates paused seconds
   */
  const resumeTimer = useCallback(async () => {
    if (!activeSessionId || !lastPauseTime) {
      console.log('resumeTimer: Missing activeSessionId or lastPauseTime, returning early');
      return;
    }

    console.log('resumeTimer: Starting resume with current state:', {
      lastPauseTime,
      pausedSeconds,
      isRunning,
      activeSessionId
    });

    setIsRunning(true);
    const now = new Date();
    const pauseDuration = Math.floor((now - lastPauseTime) / 1000);
    console.log('resumeTimer: Calculated pause duration:', pauseDuration, 'seconds');

    const newPausedSeconds = pausedSeconds + pauseDuration;
    setPausedSeconds(newPausedSeconds);
    setLastPauseTime(null);
    
    try {
      const formattedDate = now.toISOString().slice(0, 19).replace('T', ' ');
      
      console.log('resumeTimer: Updating database with:', {
        is_running: true,
        last_updated: formattedDate,
        paused_seconds: newPausedSeconds
      });

      const { data, error } = await supabase
        .from('active_sessions')
        .update({
          is_running: true,
          last_updated: formattedDate,
          paused_seconds: newPausedSeconds
        })
        .eq('id', activeSessionId)
        .select()
        .single();

      if (error) {
        console.error('resumeTimer: Database update error:', error);
        throw error;
      }

      console.log('resumeTimer: Database update successful, updated record:', data);
    } catch (err) {
      console.error('resumeTimer: Error in resume operation:', err);
    }
  }, [activeSessionId, lastPauseTime, pausedSeconds]);

  /**
   * Adds time to the current session
   * 
   * @param {number} seconds - Number of seconds to add
   */
  const addTime = useCallback(async (seconds) => {
    if (!activeSessionId) return;

    const newRemainingTime = remainingTime + seconds;
    const newAddedTime = addedTime + seconds;
    
    setRemainingTime(newRemainingTime);
    setAddedTime(newAddedTime);
    
    try {
      const { error } = await supabase
        .from('active_sessions')
        .update({
          current_time: newRemainingTime,
          added_time: newAddedTime,
          last_updated: new Date().toISOString().slice(0, 19).replace('T', ' ')
        })
        .eq('id', activeSessionId);

      if (error) throw error;
    } catch (err) {
      console.error('Error adding time:', err);
    }
  }, [activeSessionId, remainingTime, addedTime]);

  /**
   * Formats seconds into HH:MM:SS format
   * 
   * @param {number} sec - Time in seconds
   * @returns {string} Formatted time string
   */
  const formatTime = useCallback((sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }, []);

  /**
   * Timer tick effect
   * 
   * This effect:
   * 1. Updates remaining time every second
   * 2. Synchronizes timer state with database
   * 3. Handles timer completion
   * 4. Cleans up interval on unmount
   */
  useEffect(() => {
    if (!isRunning || !activeSessionId) return;

    const interval = setInterval(async () => {
      setRemainingTime((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });

      const { error } = await supabase
        .from('active_sessions')
        .update({
          current_time: remainingTime - 1,
          last_updated: new Date().toISOString().slice(0, 19).replace('T', ' ')
        })
        .eq('id', activeSessionId);

      if (error) {
        console.error('Error updating active session:', error);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, activeSessionId, remainingTime]);

  return {
    remainingTime,
    setRemainingTime,
    isRunning,
    setIsRunning,
    accumulatedTime,
    setAccumulatedTime,
    pauseTimer,
    resumeTimer,
    formatTime,
    addTime,
    pauseCount,
    pausedSeconds,
    addedTime,
    setAddedTime
  };
}; 