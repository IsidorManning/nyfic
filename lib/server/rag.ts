"use server";

import OpenAI from 'openai';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createServerSupabase } from '@/lib/supabase/server';
import { fetchUserData, formatUserDataForPrompt } from '../utils/userDataAggregator';
import { querySimilarEmbeddings } from './embeddingUtils';
import { getCache, setCache } from '../utils/cache';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const resolveClient = async (
  client?: GenericSupabaseClient | null
): Promise<GenericSupabaseClient> => client ?? (await createServerSupabase());

export async function getUserSummary(
  userId: string,
  client?: GenericSupabaseClient | null
): Promise<string> {
  const supabase = await resolveClient(client);
  const cached = await getCache(userId, supabase);
  if (cached) return cached;

  const data = await fetchUserData(userId, supabase);
  if (!data.sessions || data.sessions.length === 0) return '';

  const prompt = `
  You are an expert educational psychologist and study mentor.
  Your job is to read raw user study data and distill it into a concise profile:
  - Key goals and progress
  - Strengths & weaknesses
  - Any recurring challenges they face
  - Study habits and patterns
  - Areas for improvement
  - Their predominant study habits (frequency, session length)
  - Recommendations for future study
  
  Use the data to create a summary that captures the user's current study journey.
  Keep your output focused, factual, and no more than 200-300 tokens.

  Here's the data:
  ${formatUserDataForPrompt(data)}
  `.trim();

  const chat = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    max_tokens: 300,
  });
  const summary = chat.choices?.[0]?.message?.content?.trim() || '';
  await setCache(userId, summary, supabase);
  return summary;
}

export async function updateUserSummary(
  userId: string,
  newData: Record<string, unknown> = {},
  client?: GenericSupabaseClient | null
): Promise<string> {
  const supabase = await resolveClient(client);
  if (!userId) return '';
  const current = await getUserSummary(userId, supabase);
  const prompt = `Update the following user study summary with this new data.\n\nCurrent summary:\n${current}\n\nNew data:\n${JSON.stringify(
    newData
  )}`;
  const chat = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
    max_tokens: 300,
  });
  const summary = chat.choices?.[0]?.message?.content?.trim() || current;
  await setCache(userId, summary, supabase);
  return summary;
}

export async function retrieveRelevantContext(
  userId: string,
  query: string,
  k = 5,
  client?: GenericSupabaseClient | null
): Promise<string> {
  const supabase = await resolveClient(client);
  const results = await querySimilarEmbeddings(query, userId, k, supabase);
  if (!results || results.length === 0) return '';
  return results
    .map((row: Record<string, any>, index: number) => `${index + 1}. ${row.content}`)
    .join('\n');
}
