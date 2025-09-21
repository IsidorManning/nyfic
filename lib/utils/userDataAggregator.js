import { fetchStudySessions } from './fetching/sessionFetchers';
import {
  fetchTopicData,
  fetchGoalsData,
  fetchProductivityData,
} from './fetching/analyticsFetchers';
import { fetchStreakData } from './fetching/streakFetchers';
import { fetchMaterials } from './materialUtils';
import { fetchFlashcardSets, fetchFlashcards } from './flashcardUtils';
import { formatSessionsForPrompt } from './aiHelpers';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export const fetchUserData = async (userId, client = supabase) => {
  if (!userId) return {};

  const [
    sessions,
    topics,
    goals,
    materialsRes,
    setsRes,
    productivity,
    streak,
  ] = await Promise.all([
    fetchStudySessions(userId, {}, client),
    fetchTopicData(userId, client),
    fetchGoalsData(userId, client),
    fetchMaterials(userId, undefined, client),
    fetchFlashcardSets(userId, undefined, client),
    fetchProductivityData(userId, client),
    fetchStreakData(userId, client),
  ]);

  const materials = materialsRes?.data ?? materialsRes ?? [];
  const flashcardSets = setsRes?.data ?? setsRes ?? [];

  const flashcards = [];
  for (const set of flashcardSets) {
    const { data } = await fetchFlashcards(set.id, client);
    flashcards.push(...(data || []));
  }

  return {
    sessions,
    topics,
    goals,
    materials,
    flashcardSets,
    flashcards,
    productivity,
    streak,
  };
};

export const formatUserDataForPrompt = (data = {}) => {
  const {
    sessions = [],
    topics = [],
    goals = [],
    materials = [],
    flashcardSets = [],
    productivity = [],
    streak = null,
  } = data;

  const blocks = [];

  if (goals.length) {
    const summary = goals
      .map((g) => `${g.title || g.name || g.goal_type}: ${g.goal_status}`)
      .join('\n');
    blocks.push(`Goals:\n${summary}`);
  }

  if (topics.length) {
    const list = topics.map((t) => t.name).join(', ');
    blocks.push(`Topics: ${list}`);
  }

  if (materials.length) {
    const list = materials.map((m) => m.title || m.name).filter(Boolean).join(', ');
    if (list) blocks.push(`Materials: ${list}`);
  }

  if (flashcardSets.length) {
    const list = flashcardSets.map((s) => s.title).join(', ');
    blocks.push(`Flashcard Sets: ${list}`);
  }

  if (Array.isArray(productivity) && productivity.length) {
    const best = productivity.reduce((a, b) =>
      b.effectiveHours > (a.effectiveHours || 0) ? b : a
    );
    blocks.push(
      `Peak Productivity Hour: ${best.hour}:00 with ${best.effectiveHours.toFixed(2)} effective hrs`
    );
  }

  if (streak && typeof streak.currentStreak === 'number') {
    blocks.push(
      `Streak: ${streak.currentStreak} days (Longest: ${streak.longestStreak})`
    );
  }

  if (sessions.length) {
    blocks.push(`Recent Sessions:\n${formatSessionsForPrompt(sessions)}`);
  }

  return blocks.join('\n\n');
};