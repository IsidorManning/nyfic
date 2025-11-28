import type { SupabaseClient } from '@supabase/supabase-js';
import { fetchStudySessions } from './fetching/sessionFetchers';
import { fetchStreakData } from './fetching/streakFetchers';
import { formatSessionsForPrompt } from './aiHelpers';
import { fetchDashboardInsights } from './fetching/dashboardInsights';
import { applySpacedRepetitionDecay } from './spacedRepetitionUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

type GenericSupabaseClient = SupabaseClient<any, any, any>;
type GenericRecord = Record<string, any>;

const supabase = createBrowserSupabase();

type FlashcardSet = {
  id: string;
  title?: string | null;
  [key: string]: unknown;
};

type Flashcard = {
  front?: string;
  back?: string;
  [key: string]: unknown;
};

export interface AggregatedUserData {
  sessions: GenericRecord[];
  topics: GenericRecord[];
  goals: GenericRecord[];
  materials: GenericRecord[];
  flashcardSets: FlashcardSet[];
  flashcards: Flashcard[];
  productivity: GenericRecord[] | GenericRecord | [];
  streak: GenericRecord | null;
}

export const fetchUserData = async (
  userId: string,
  client: GenericSupabaseClient = supabase
): Promise<AggregatedUserData> => {
  if (!userId) {
    return {
      sessions: [],
      topics: [],
      goals: [],
      materials: [],
      flashcardSets: [],
      flashcards: [],
      productivity: [],
      streak: null,
    };
  }

  const [
    sessions,
    topicResponse,
    goalsResponse,
    materialsRes,
    setsRes,
    flashcardsRes,
    insights,
    streak,
  ] = await Promise.all([
    fetchStudySessions(userId, {}, client),
    client.from('topics').select('*').eq('user_id', userId),
    client.from('study_goals').select('*').eq('user_id', userId),
    client.from('materials').select('*').eq('user_id', userId),
    client.from('flashcard_sets').select('*').eq('user_id', userId),
    client.from('flashcards').select('*').eq('user_id', userId),
    fetchDashboardInsights(userId, new Date(), client),
    fetchStreakData(userId, client),
  ]);

  const toRecordArray = (value: unknown): GenericRecord[] =>
    Array.isArray(value) ? (value as GenericRecord[]) : [];

  const materials = Array.isArray(materialsRes?.data) ? (materialsRes.data as GenericRecord[]) : [];
  const flashcardSets = Array.isArray(setsRes?.data) ? (setsRes.data as FlashcardSet[]) : [];
  const flashcards = Array.isArray(flashcardsRes?.data) ? (flashcardsRes.data as Flashcard[]) : [];

  const topics = applySpacedRepetitionDecay(
    Array.isArray(topicResponse?.data) ? (topicResponse.data as GenericRecord[]) : [],
  );
  const goals = Array.isArray(goalsResponse?.data) ? (goalsResponse.data as GenericRecord[]) : [];

  return {
    sessions: toRecordArray(sessions),
    topics: toRecordArray(topics),
    goals: toRecordArray(goals),
    materials,
    flashcardSets,
    flashcards,
    productivity: Array.isArray(insights?.hourlyProductivity)
      ? (insights?.hourlyProductivity as GenericRecord[])
      : [],
    streak: streak && typeof streak === 'object' ? (streak as GenericRecord) : null,
  };
};

export const formatUserDataForPrompt = (
  data: Partial<AggregatedUserData> = {}
): string => {
  const {
    sessions = [],
    topics = [],
    goals = [],
    materials = [],
    flashcardSets = [],
    productivity = [],
    streak = null,
  } = data;

  const blocks: string[] = [];

  if (Array.isArray(goals) && goals.length) {
    const summary = goals
      .map((g: any) => `${g.title || g.name || g.goal_type}: ${g.goal_status}`)
      .join('\n');
    blocks.push(`Goals:\n${summary}`);
  }

  if (Array.isArray(topics) && topics.length) {
    const list = topics.map((t: any) => t.name).join(', ');
    blocks.push(`Topics: ${list}`);
  }

  if (Array.isArray(materials) && materials.length) {
    const list = materials
      .map((m: any) => m.title || m.name)
      .filter(Boolean)
      .join(', ');
    if (list) blocks.push(`Materials: ${list}`);
  }

  if (Array.isArray(flashcardSets) && flashcardSets.length) {
    const list = flashcardSets.map((s) => s.title).join(', ');
    blocks.push(`Flashcard Sets: ${list}`);
  }

  if (Array.isArray(productivity) && productivity.length) {
    const best = productivity.reduce<GenericRecord | null>(
      (current, candidate) => {
        if (!current) return candidate;
        const candidateHours = Number(candidate.effectiveHours ?? 0);
        const currentHours = Number(current.effectiveHours ?? 0);
        return candidateHours > currentHours ? candidate : current;
      },
      null,
    );
    if (best && typeof best.hour === 'number' && typeof best.effectiveHours === 'number') {
      blocks.push(
        `Peak Productivity Hour: ${best.hour}:00 with ${best.effectiveHours.toFixed(
          2,
        )} effective hrs`,
      );
    }
  }

  if (streak && typeof (streak as any).currentStreak === 'number') {
    blocks.push(
      `Streak: ${(streak as any).currentStreak} days (Longest: ${(streak as any).longestStreak})`
    );
  }

  if (Array.isArray(sessions) && sessions.length) {
    blocks.push(`Recent Sessions:\n${formatSessionsForPrompt(sessions)}`);
  }

  return blocks.join('\n\n');
};
