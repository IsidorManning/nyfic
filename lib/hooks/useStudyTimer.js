import { useState, useCallback, useEffect, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { validateTopicId } from '../utils/sessionUtils';
import { evaluateStudyChallenges } from '../utils/challengeUtils';
import { evaluateStudyGoals } from '../utils/goalUtils';
import { updateTopicReview } from '../utils/spacedRepetitionUtils';

/**
 * useStudySession Hook
 * 
 * This hook manages the state and persistence of study sessions, including:
 * - Active session tracking
 * - Session start/end times
 * - Topic selection
 * - Break management
 * - Study time storage
 * 
 * The hook provides functionality to:
 * - Start new study sessions
 * - End existing sessions
 * - Handle session interruptions
 * - Manage break periods
 * - Persist session data to the database
 */

export const useStudyTimer = (user) => {
  // Core session state
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [sessionStartTime, setSessionStartTime] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [isBreak, setIsBreak] = useState(false);
  const [storedStudyTime, setStoredStudyTime] = useState(null);
  // Timer state
  const [remainingTime, setRemainingTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [accumulatedTime, setAccumulatedTime] = useState(0);
  const [addedTime, setAddedTime] = useState(0);
  const [pauseCount, setPauseCount] = useState(0);
  const [pausedSeconds, setPausedSeconds] = useState(0);
  const [lastPauseTime, setLastPauseTime] = useState(null);
  const pauseStart = useRef(null);

  const updateSessionFields = useCallback(async (fields) => {
    if (!activeSessionId) return;
    await supabase
      .from('active_sessions')
      .update({
        ...fields,
        last_updated: new Date().toISOString().slice(0, 19).replace('T', ' ')
      })
      .eq('id', activeSessionId);
  }, [activeSessionId]);

  const pauseTimer = useCallback(async () => {
    if (!isRunning) return;
    setIsRunning(false);
    setPauseCount(c => c + 1);
    pauseStart.current = new Date();
    await updateSessionFields({ 
        is_running: false, 
        pause_count: pauseCount + 1 
      }
    );
  }, [isRunning, pauseCount, updateSessionFields]);

  const resumeTimer = useCallback(async () => {
    if (isRunning || !pauseStart.current) return;
    const now = new Date();
    const diff = Math.floor((now - pauseStart.current) / 1000);
    pauseStart.current = null;
    setPausedSeconds(s => s + diff);
    setIsRunning(true);
    await updateSessionFields({ is_running: true, paused_seconds: pausedSeconds + diff });
  }, [isRunning, pausedSeconds, updateSessionFields]);

  const addTime = useCallback(async (sec) => {
    if (sec <= 0) return;
    setRemainingTime(t => t + sec);
    setAddedTime(t => t + sec);
    await updateSessionFields({ current_time: remainingTime + sec, added_time: addedTime + sec });
  }, [remainingTime, addedTime, updateSessionFields]);

  const formatTime = useCallback((sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }, []);

  useEffect(() => {
    if (!isRunning) return;
    const id = setInterval(() => {
      setRemainingTime(t => {
        if (t <= 1) {
          clearInterval(id);
          updateSessionFields({ current_time: 0 });
          // Mark timer as stopped so a new interval can start on the next session
          setIsRunning(false)
          return 0;
        }
        const next = t - 1;
        updateSessionFields({ current_time: next });
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning, updateSessionFields]);

  /**
   * Starts a new study session
   * 
   * This function:
   * 1. Validates the user and topic ID
   * 2. Creates a new session record in the database
   * 3. Cleans up any existing active sessions
   * 4. Returns session initialization data
   * 
   * @param {number} initialTime - Initial time in seconds
   * @param {boolean} isBreakSession - Whether this is a break session
   * @returns {Object|null} Session data if successful, null if failed
   */
  const startSession = useCallback(async (initialTime, isBreakSession = false,) => {
    if (!user) return;
    const startTime = new Date();
    const formattedDate = startTime.toISOString().slice(0, 19).replace('T', ' ');
    
    try {
      // Validate and format topic ID if present
      let topicId = null;
      let topicName = '';
      if (selectedTopic?.id) {
        const idStr = String(selectedTopic.id);
        // Check if it's a UUID
        const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        // Check if it's a numeric ID
        const numericPattern = /^\d+$/;
        
        if (uuidPattern.test(idStr) || numericPattern.test(idStr)) {
          topicId = idStr;
          topicName = selectedTopic.name;
        } else {
          console.error('Invalid topic ID format:', idStr);
          throw new Error('Invalid topic ID format. Expected UUID or numeric ID.');
        }
      }
      
      // Prepare session data
      const sessionData = {
        user_id: user.id,
        start_time: formattedDate,
        initial_time: initialTime,
        current_time: initialTime,
        is_running: true,
        is_break: isBreakSession,
        break_time: 0,
        stored_study_time: 0,
        last_updated: formattedDate,
        topic_id: topicId,
        topic_name: topicName,
        added_time: 0,
        pause_count: 0,
        paused_seconds: 0
      };
      
      // Clean up any existing active session
      if (activeSessionId) {
        const { error: deleteError } = await supabase
          .from('active_sessions')
          .delete()
          .eq('id', activeSessionId);

        if (deleteError) {
          console.error('Error deleting old session:', deleteError);
        }
      }

      // Create new session
      const { data, error } = await supabase
        .from('active_sessions')
        .insert(sessionData)
        .select()
        .maybeSingle();

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      if (!data) {
        throw new Error('No data returned from session creation');
      }

      return {
        id: data.id,
        startTime,
        remainingTime: initialTime
      };
    } catch (err) {
      console.error('Error starting session:', err);
      return null;
    }
  }, [user, selectedTopic, activeSessionId, storedStudyTime]);

  const updateSession = useCallback(async (initialTime, isBreakSession = false) => {
    if (!user || !activeSessionId) return null;

    const startTime = new Date();
    const formattedDate = startTime.toISOString().slice(0, 19).replace('T', ' ');

    try {
      const { data, error } = await supabase
        .from('active_sessions')
        .update({
          initial_time: initialTime,
          current_time: initialTime,
          is_running: true,
          is_break: isBreakSession,
          last_updated: formattedDate
        })
        .eq('id', activeSessionId)
        .select()
        .maybeSingle();

      if (error) throw error;

      return {
        id: activeSessionId,
        startTime,
        remainingTime: initialTime
      };
    } catch (err) {
      console.error('Error updating session:', err);
      return null;
    }
  }, [user, activeSessionId]);

  const addStudyTime = useCallback(async (seconds) => {
    if (!activeSessionId) return;

    try {
      const { data: current, error: fetchError } = await supabase
        .from('active_sessions')
        .select('stored_study_time')
        .eq('id', activeSessionId)
        .maybeSingle();

      if (fetchError) throw fetchError;

      const newTime = (current?.stored_study_time || 0) + seconds;

      const { error: updateError } = await supabase
        .from('active_sessions')
        .update({ stored_study_time: newTime })
        .eq('id', activeSessionId);

      if (updateError) throw updateError;
    } catch (err) {
      console.error('Error updating study time:', err);
    }
  }, [activeSessionId]);

  const addBreakTime = useCallback(async (seconds) => {
    if (!activeSessionId) return;

    try {
      const { data: current, error: fetchError } = await supabase
        .from('active_sessions')
        .select('break_time')
        .eq('id', activeSessionId)
        .maybeSingle();

      if (fetchError) throw fetchError;

      const newTime = (current?.break_time || 0) + seconds;

      const { error: updateError } = await supabase
        .from('active_sessions')
        .update({ break_time: newTime })
        .eq('id', activeSessionId);

      if (updateError) throw updateError;
    } catch (err) {
      console.error('Error updating break time:', err);
    }
  }, [activeSessionId]);


  const updateTopicTotalTime = useCallback(async (topic_id, study_time) => {
    // First get current total study time
    const { data: topicData, error: topicFetchError } = await supabase
    .from('topics')
    .select('total_study_time')
    .eq('topic_id', topic_id)
    .maybeSingle();

    if (topicFetchError) {
      console.error('Error fetching topic data:', topicFetchError);
    } else {
      // Calculate new total study time
      const currentTotalTime = topicData?.total_study_time || 0;
      const newTotalTime = currentTotalTime + study_time;

      // Update topic's total study time
      const { error: topicUpdateError } = await supabase
        .from('topics')
        .update({ total_study_time: newTotalTime })
        .eq('topic_id', topic_id);

      if (topicUpdateError) {
        console.error('Error updating topic total study time:', topicUpdateError);
      } else {
        console.log('Successfully updated topic total study time to:', newTotalTime);
      }
    }
  }, [])

  /**
   * Ends the current study session
   * 
   * This function:
   * 1. Calculates total session duration
   * 2. Records the session in the study_sessions table
   * 3. Cleans up the active session
   * 4. Handles any break time that occurred
   * 5. Records pause statistics and added time
   * 
   * @param {boolean} interrupted - Whether the session was interrupted
   * @param {Object} timerStats - Statistics from the timer state
   * @param {number} timerStats.pauseCount - Number of times the timer was paused
   * @param {number} timerStats.pausedSeconds - Total seconds spent paused
   * @param {number} timerStats.addedTime - Total seconds added to the timer
   * @returns {boolean} Success status of the operation
   */
  const endSession = useCallback(async (interrupted = false, timerStats = {}) => {
    if (!activeSessionId) return;

    const endedAt = new Date();

    try {
      const { data: activeSession, error: fetchError } = await supabase
        .from('active_sessions')
        .select('*')
        .eq('id', activeSessionId)
        .maybeSingle();

      if (fetchError) throw fetchError;

      // stored start_time uses "YYYY-MM-DD HH:MM:SS" (UTC) format without timezone
      // convert to a valid ISO string to ensure correct parsing across time zones
      const isoStart = activeSession.start_time.replace(' ', 'T') + 'Z';
      const sessionStart = new Date(isoStart);      const totalSeconds = Math.floor((endedAt - sessionStart) / 1000);

      const breakTime = activeSession?.break_time || 0;
      const actualStudyTime = activeSession?.stored_study_time || (totalSeconds - breakTime);

      // If there's a topic, update its total study time
      if (activeSession?.topic_id) {
        console.log('Updating total study time for topic:', activeSession.topic_id);
        updateTopicTotalTime(activeSession.topic_id, actualStudyTime)
        await updateTopicReview(supabase, activeSession.topic_id);
      }

      // Record completed session with all statistics
      const { error: sessionError } = await supabase
        .from('study_sessions')
        .insert({
          user_id: user.id,
          start_time: sessionStart.toISOString().slice(0, 19).replace('T', ' '),
          end_time: endedAt.toISOString().slice(0, 19).replace('T', ' '),
          total_seconds: totalSeconds,
          break_time: breakTime,
          pause_count: timerStats.pauseCount || 0,
          paused_seconds: timerStats.pausedSeconds || 0,
          added_time: timerStats.addedTime || 0,
          interrupted: interrupted,
          topic_id: activeSession?.topic_id || selectedTopic?.id || null,
          topic_name: activeSession?.topic_name || selectedTopic?.name || null
        });

      if (sessionError) throw sessionError;
      
      // Update progress for all active goals
      try {
        const { data: activeGoals, error: goalsError } = await supabase
          .from('study_goals')
          .select('id, current_value, target_value')
          .eq('user_id', user.id)
          .eq('goal_status', 'active');

        if (goalsError) {
          console.error('Error fetching active goals:', goalsError);
        } else if (activeGoals && activeGoals.length > 0) {
          const hours = actualStudyTime / 3600;
          for (const goal of activeGoals) {
            const newValue = (goal.current_value || 0) + hours;
            const updates = { current_value: newValue };
            if (newValue >= goal.target_value) {
              updates.goal_status = 'completed';
              updates.current_value = goal.target_value;
            }
            const { error: updateError } = await supabase
              .from('study_goals')
              .update(updates)
              .eq('id', goal.id);
            if (updateError) {
              console.error('Error updating goal progress:', updateError);
            }
          }
        }
      } catch (goalUpdateErr) {
        console.error('Unexpected error updating goals:', goalUpdateErr);
      }

      // Clean up active session 
      const { error: deleteError } = await supabase
        .from('active_sessions')
        .delete()
        .eq('id', activeSessionId);

      if (deleteError) throw deleteError;

      await evaluateStudyChallenges(user.id);
      await evaluateStudyGoals(user.id);

      return true;
    } catch (err) {
      console.error('Error ending session:', err);
      return false;
    }
  }, [activeSessionId, user, selectedTopic]);

  return {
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
    startSession: startSession,
    updateSession,
    addStudyTime,
    addBreakTime,
    endSession,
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
    addTime
  };
};
