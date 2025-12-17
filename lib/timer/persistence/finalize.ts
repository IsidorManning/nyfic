/**
 * Module: lib/timer/persistence/finalize.ts
 *
 * Purpose:
 *   - Finalise an active study session into `study_sessions` and clean up persistence artefacts.
 *
 * Responsibilities:
 *   - Compute actual study time accounting for breaks, pauses, and added time.
 *   - Update related tables (topics, goals, challenges) and request embeddings.
 *   - Remove the active session row once finalisation completes.
 *
 * Out of scope:
 *   - Dispatching engine controls (caller triggers reset separately).
 *   - Handling UI state beyond returning the inserted row.
 *
 * Key invariants:
 *   - Actual study time = total elapsed − breakSeconds − pausedSeconds (never negative).
 *
 * Side effects:
 *   - Performs Supabase reads/writes, challenge/goal evaluations, and embedding updates.
 *
 * Public API:
 *   - finalizeSession: persists the session summary and clears active session state.
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { evaluateStudyChallenges } from '@/lib/utils/challengeUtils';
import { evaluateStudyGoals } from '@/lib/utils/goalUtils';
import { requestEmbeddingUpdate } from '@/lib/embeddingClient';
import { getUserPlan } from '@/lib/utils/subscriptionUtils';
import { updateTopicReview } from '@/lib/utils/spacedRepetitionUtils';
import { parseSupabaseTimestamp, validateTopicId } from '@/lib/utils/sessionUtils';
import type { TimerState } from '../engine/types';
import { MirrorRefs, resolveSessionTopic, resetRefs } from './refs';
import { toNumber } from './utils';
import type { ActiveSessionMirrorOptions, ActiveSessionRow, StudySessionRow } from './types';

const updateTopicTotals = async (client: SupabaseClient, topicId: string | null, actualStudyTime: number) => {
  if (!topicId) return;
  try {
    const { data, error } = await client
      .from('topics')
      .select('total_study_time')
      .eq('topic_id', topicId)
      .maybeSingle<{ total_study_time: number }>();
    if (!error) {
      const newTotal = Math.max(0, toNumber(data?.total_study_time, 0) + actualStudyTime);
      await client.from('topics').update({ total_study_time: newTotal }).eq('topic_id', topicId);
      await updateTopicReview(topicId).catch((err) => console.error('Failed to update topic review:', err));
    }
  } catch (err) {
    console.error('Failed to update topic totals:', err);
  }
};

const requestSessionEmbedding = async (
  client: SupabaseClient,
  userId: string,
  row: StudySessionRow | null,
) => {
  if (!row) return;
  try {
    // Skip embedding updates for non‑Pro plans to avoid slowing down finalize
    const plan = await getUserPlan(userId, client as any);
    if (plan !== 'pro') return;

    const { data: sess } = await client.auth.getSession();
    const accessToken = sess?.session?.access_token ?? null;
    if (!accessToken) {
      console.warn('Skipping embedding update: missing access token');
      return;
    }
    await requestEmbeddingUpdate('study_sessions', row, 'upsert', accessToken);
  } catch (err) {
    console.error('Embedding update failed:', err);
  }
};

const cleanupActiveSession = async (client: SupabaseClient, id: string) => {
  try {
    await client.from('active_sessions').delete().eq('id', id);
  } catch (err) {
    console.error('Failed to delete active session:', err);
  }
};

export const finalizeSession = async (
  client: SupabaseClient,
  options: ActiveSessionMirrorOptions,
  refs: MirrorRefs,
  next: TimerState,
  opts: { interrupted?: boolean; notes?: string } = {},
): Promise<StudySessionRow | null> => {
  const activeSessionId = refs.activeSessionId;
  if (!options.userId || !activeSessionId) return null;

  const { data: active, error } = await client
    .from('active_sessions')
    .select('*')
    .eq('id', activeSessionId)
    .maybeSingle<ActiveSessionRow & {
      break_time?: number;
      pause_count?: number;
      paused_seconds?: number;
      added_time?: number;
    }>();

  if (error) {
    console.error('Failed to load active session before finalize:', error);
    return null;
  }

  const end = new Date();
  const start = parseSupabaseTimestamp(active?.start_time) ?? refs.sessionStart ?? end;
  const totalSeconds = Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));
  const breakSeconds = Math.max(0, toNumber(active?.break_time, refs.accumulatedBreak));
  const pausedSeconds = Math.max(0, toNumber(active?.paused_seconds, next.stats.pausedSeconds));
  const pauseCount = Math.max(0, toNumber(active?.pause_count, next.stats.pauseCount));
  const addedTime = Math.max(0, toNumber(active?.added_time, next.stats.addedTime));
  const focusSeconds = Math.max(0, toNumber(active?.focus_time, refs.accumulatedFocus));
  const computedStudyTime = Math.max(0, totalSeconds - breakSeconds - pausedSeconds);
  const focusSecondsCapped = Math.min(focusSeconds, computedStudyTime);
  const actualStudyTime = focusSeconds > 0 ? focusSecondsCapped : computedStudyTime;

  const topic = resolveSessionTopic(options, refs);
  let topicId: string | null = null;
  if (topic) {
    const candidate = topic.topic_id;
    if (candidate) {
      try {
        topicId = validateTopicId(candidate);
      } catch (err) {
        console.warn('Ignoring invalid topic id during finalize:', candidate, err);
        topicId = null;
      }
    }
  }

  await updateTopicTotals(client, topicId, actualStudyTime);

  const insertPayload = {
    user_id: options.userId,
    start_time: start.toISOString(),
    end_time: end.toISOString(),
    total_seconds: actualStudyTime,
    break_time: breakSeconds,
    pause_count: pauseCount,
    paused_seconds: pausedSeconds,
    added_time: addedTime,
    interrupted: Boolean(opts.interrupted),
    pomodoro: next.mode === 'pomodoro',
    topic_id: topicId,
    topic_name: topic?.name ?? null,
    notes: opts.notes ?? null,
  };

  const { data: sessionRow, error: insertError } = await client
    .from('study_sessions')
    .insert(insertPayload)
    .select()
    .maybeSingle<StudySessionRow>();

  if (insertError) {
    console.error('Failed to create study session:', insertError);
    return null;
  }

  await requestSessionEmbedding(client, options.userId, sessionRow ?? null);
  await cleanupActiveSession(client, activeSessionId);

  try {
    await evaluateStudyChallenges(options.userId);
    await evaluateStudyGoals(options.userId);
  } catch (err) {
    console.error('Failed to evaluate challenges/goals:', err);
  }

  resetRefs(refs);

  return sessionRow ?? null;
};
