import { useState, useCallback } from 'react';
import { validateTopicId, parseSupabaseTimestamp } from '../../utils/sessionUtils';
import { evaluateStudyChallenges } from '../../utils/challengeUtils';
import { evaluateStudyGoals } from '../../utils/goalUtils';
import { updateTopicReview } from '../../utils/spacedRepetitionUtils';
import { requestEmbeddingUpdate } from '@/lib/embeddingClient';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();
/**
 * useSessionPersistence
 *
 * Handles persistence of study sessions to Supabase.
 */
export const useSessionPersistence = (user) => {
  // Core session state
  const [activeSessionId, setActiveSessionIdState] = useState(null);
  const [sessionStartTime, setSessionStartTime] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [isBreak, setIsBreak] = useState(false);
  const [storedStudyTime, setStoredStudyTime] = useState(null);

  const setActiveSessionId = useCallback(
    (value) => {
      if (typeof value === 'function') {
        setActiveSessionIdState((prev) => {
          const nextValue = value(prev);
          return nextValue ? String(nextValue) : null;
        });
        return;
      }

      setActiveSessionIdState(value ? String(value) : null);
    },
    [setActiveSessionIdState]
  );

  const performSessionUpdate = useCallback(
    async (fields = {}) => {
      if (!activeSessionId) return;
      if (!fields || Object.keys(fields).length === 0) return;

      await supabase
        .from('active_sessions')
        .update({
          ...fields,
          last_updated: new Date().toISOString(),
        })
        .eq('id', activeSessionId);
    },
    [activeSessionId]
  );

  const updateSessionFields = useCallback(
    async (fields = {}) => {
      await performSessionUpdate(fields);
    },
    [performSessionUpdate]
  );

  const persistCurrentTime = useCallback(
    async (currentTime, fields = {}) => {
      const payload = { ...fields };
      if (typeof currentTime === 'number') {
        payload.current_time = currentTime;
      }

      await performSessionUpdate(payload);
    },
    [performSessionUpdate]
  );

  const startSession = useCallback(
    async (initialTime, isBreakSession = false) => {
      if (!user) return;
      const startTime = new Date();
      const formattedDate = startTime.toISOString();

      try {
        const topicId = validateTopicId(selectedTopic?.topic_id);
        const topicName = selectedTopic?.name ?? '';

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
          paused_seconds: 0,
          notes: '',
          todos: [],
        };

        if (activeSessionId) {
          const { error: deleteError } = await supabase
            .from('active_sessions')
            .delete()
            .eq('id', activeSessionId);
          if (deleteError) {
            console.error('Error deleting old session:', deleteError);
          }
        }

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
          id: String(data.id),
          startTime,
          remainingTime: initialTime,
        };
      } catch (err) {
        console.error('Error starting session:', err);
        return null;
      }
    },
    [user, selectedTopic, activeSessionId]
  );

  const updateSession = useCallback(
    async (initialTime, isBreakSession = false) => {
      if (!user || !activeSessionId) return null;

      const startTime = new Date();
      const formattedDate = startTime.toISOString();

      try {
        const { data, error } = await supabase
          .from('active_sessions')
          .update({
            initial_time: initialTime,
            current_time: initialTime,
            is_running: true,
            is_break: isBreakSession,
            last_updated: formattedDate,
          })
          .eq('id', activeSessionId)
          .select()
          .maybeSingle();

        if (error) throw error;

        return {
          id: String(activeSessionId),
          startTime,
          remainingTime: initialTime,
        };
      } catch (err) {
        console.error('Error updating session:', err);
        return null;
      }
    },
    [user, activeSessionId]
  );

  const addStudyTime = useCallback(
    async (seconds) => {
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
    },
    [activeSessionId]
  );

  const addBreakTime = useCallback(
    async (seconds) => {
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
    },
    [activeSessionId]
  );

  const updateTopicTotalTime = useCallback(async (topic_id, study_time) => {
    const { data: topicData, error: topicFetchError } = await supabase
      .from('topics')
      .select('total_study_time')
      .eq('topic_id', topic_id)
      .maybeSingle();

    if (topicFetchError) {
      console.error('Error fetching topic data:', topicFetchError);
    } else {
      const currentTotalTime = topicData?.total_study_time || 0;
      const newTotalTime = currentTotalTime + study_time;

      const { error: topicUpdateError } = await supabase
        .from('topics')
        .update({ total_study_time: newTotalTime })
        .eq('topic_id', topic_id);

      if (topicUpdateError) {
        console.error('Error updating topic total study time:', topicUpdateError);
      }
    }
  }, []);

  const endTimer = useCallback(
    async (interrupted = false, timerStats = {}, notes = null) => {
      if (!activeSessionId) return;

      const endedAt = new Date();

      try {
        const { data: activeSession, error: fetchError } = await supabase
          .from('active_sessions')
          .select('*')
          .eq('id', activeSessionId)
          .maybeSingle();

        if (fetchError) throw fetchError;

        let sessionStart = parseSupabaseTimestamp(
          activeSession.start_time || activeSession.created_at
        );
        if (!sessionStart || isNaN(sessionStart.getTime())) {
          sessionStart = sessionStartTime || endedAt;
        }
        const totalSeconds = Math.max(
          0,
          Math.floor((endedAt - sessionStart) / 1000)
        );
        const breakTime = activeSession?.break_time || 0;
        const pausedTime = activeSession?.paused_seconds || 0;
        const actualStudyTime = Math.max(0, totalSeconds - breakTime - pausedTime);

        if (activeSession?.topic_id) {
          updateTopicTotalTime(activeSession.topic_id, actualStudyTime);
          await updateTopicReview(activeSession.topic_id);
        }

        const { data: sessionRow, error: sessionError } = await supabase
          .from('study_sessions')
          .insert({
            user_id: user.id,
            start_time: sessionStart.toISOString(),
            end_time: endedAt.toISOString(),
            total_seconds: actualStudyTime,
            break_time: breakTime,
            pause_count: timerStats.pauseCount || 0,
            paused_seconds: pausedTime,
            added_time: timerStats.addedTime || 0,
            interrupted: interrupted,
            pomodoro: timerStats.isPomodoro,
            topic_id: activeSession?.topic_id || selectedTopic?.id || null,
            topic_name: activeSession?.topic_name || selectedTopic?.name || null,
            notes: notes || null,
          })
          .select()
          .maybeSingle();

        if (sessionError) throw sessionError;
        const { data: sess } = await supabase.auth.getSession();
        requestEmbeddingUpdate(
          'study_sessions',
          sessionRow,
          'upsert',
          sess?.session?.access_token
        ).catch((err) => console.error('Embedding update failed:', err));

        try {
          const { data: activeGoals, error: goalsError } = await supabase
            .from('study_goals')
            .select(
              'id, current_value, target_value, goal_type, start_date, end_date, topic'
            )
            .eq('user_id', user.id)
            .eq('goal_status', 'active')
            .not('goal_type', 'eq', 'challenge');

          if (goalsError) {
            console.error('Error fetching active goals:', goalsError);
          } else if (activeGoals && activeGoals.length > 0) {
            const hours = actualStudyTime / 3600;
            const sessionTopicId =
              activeSession?.topic_id || selectedTopic?.id || null;
            for (const goal of activeGoals) {
              const startDate = goal.start_date ? new Date(goal.start_date) : null;
              const endDate = goal.end_date ? new Date(goal.end_date) : null;
              if (
                (startDate && endedAt < startDate) ||
                (endDate && sessionStart > endDate)
              ) {
                continue;
              }
              if (
                goal.goal_type === 'topic_mastery' &&
                goal.topic &&
                sessionTopicId !== goal.topic
              ) {
                continue;
              }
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

        const { error: deleteError } = await supabase
          .from('active_sessions')
          .delete()
          .eq('id', activeSessionId);

        if (deleteError) throw deleteError;

        await evaluateStudyChallenges(user.id);
        await evaluateStudyGoals(user.id);

        return sessionRow;
      } catch (err) {
        console.error('Error ending session:', err);
        return null;
      }
    },
    [activeSessionId, user, selectedTopic, sessionStartTime, updateTopicTotalTime]
  );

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
    updateSessionFields,
    persistCurrentTime,
    startSession,
    updateSession,
    addStudyTime,
    addBreakTime,
    endTimer,
  };
};

export default useSessionPersistence;