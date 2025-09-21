import OpenAI from 'openai';
// @ts-ignore - pdf-parse has no type definitions
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { extractJson } from '@/lib/utils/aiHelpers';
import {
  canGenerateFlashcards,
  recordFlashcardGeneration,
  canAddFlashcardSet,
  canAddFlashcardsToSet,
} from '@/lib/utils/quota/flashcardQuota';
import { FLASHCARD_SET_LIMITS, CARDS_PER_SET_LIMITS } from '@/lib/utils/constants';
import type { SupabaseClient } from '@supabase/supabase-js';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export type ServiceError = { message: string; status: number };
export type ServiceResult<T> =
  | { data: T; error?: undefined }
  | { data?: undefined; error: ServiceError };

export interface ValidatedRequest {
  materialId: string;
  numCards: number;
  customPrompt: string;
  title?: string;
  topicId?: string;
  topicName?: string;
  difficulty: string;
  includeExplanations: boolean;
}

export interface Flashcard {
  question: string;
  answer: string;
}

export async function validateFlashcardRequest(
  body: any,
  userId: string,
  supabase: SupabaseClient
): Promise<ServiceResult<ValidatedRequest>> {
  const {
    materialId,
    numCards = 5,
    customPrompt = '',
    title,
    topicId,
    topicName,
    difficulty = 'None',
    includeExplanations = true,
  } = body || {};

  if (!materialId) {
    return { error: { message: 'Missing materialId', status: 400 } };
  }

  const allowed = await canGenerateFlashcards(userId, numCards, supabase);
  if (!allowed) {
    return { error: { message: 'Flashcard limit reached', status: 403 } };
  }

  const setAllowed = await canAddFlashcardSet(userId, supabase);
  if (!setAllowed) {
    return {
      error: {
        message: `Free plan allows up to ${FLASHCARD_SET_LIMITS.free} flashcard sets.`,
        status: 403,
      },
    };
  }

  const cardAllowed = await canAddFlashcardsToSet(userId, null, numCards, supabase);
  if (!cardAllowed) {
    return {
      error: {
        message: `Free plan allows up to ${CARDS_PER_SET_LIMITS.free} cards per set.`,
        status: 403,
      },
    };
  }

  return {
    data: {
      materialId,
      numCards,
      customPrompt,
      title,
      topicId,
      topicName,
      difficulty,
      includeExplanations,
    },
  };
}

export async function fetchMaterialAndText(
  materialId: string,
  supabase: SupabaseClient,
  userId: string
): Promise<ServiceResult<{ material: any; text: string }>> {
  const { data: material, error: matErr } = await supabase
    .from('materials')
    .select('*')
    .eq('id', materialId)
    .single();

  if (matErr || !material || material.user_id !== userId) {
    return { error: { message: 'Material not found', status: 404 } };
  }

  if (material.file_type !== 'pdf') {
    return { error: { message: 'Only PDF materials are supported', status: 400 } };
  }

  const pathMatch = /\/materials\/(.+)$/.exec(new URL(material.file_url).pathname);
  const filePath = pathMatch ? pathMatch[1] : null;
  if (!filePath) {
    return { error: { message: 'Invalid material URL', status: 500 } };
  }

  const { data: fileData, error: fetchErr } = await supabase.storage
    .from('materials')
    .download(filePath);

  if (fetchErr || !fileData) {
    return { error: { message: 'Failed to fetch material', status: 500 } };
  }

  const buffer = Buffer.from(await fileData.arrayBuffer());
  const pdfData: any = await pdfParse(buffer);
  const text = (pdfData.text || '').slice(0, 8000);

  return { data: { material, text } };
}

export async function generateFlashcardsAI(
  text: string,
  opts: {
    numCards?: number;
    customPrompt?: string;
    difficulty?: string;
    includeExplanations?: boolean;
  } = {}
): Promise<ServiceResult<Flashcard[]>> {
  const {
    numCards = 5,
    customPrompt = '',
    difficulty = 'None',
    includeExplanations = true,
  } = opts;

  let instruction =
    customPrompt || 'Create flashcards that cover the key points of the material.';
  const props: string[] = [];
  if (difficulty && difficulty !== 'None') props.push(`Difficulty: ${difficulty}`);
  props.push(
    includeExplanations
      ? 'Include brief explanations for answers'
      : 'Provide answers without explanations'
  );
  if (props.length) instruction += ` ${props.join('. ')}.`;
  const prompt = `You are an AI mentor. ${instruction} Generate ${numCards} flashcards in JSON format with \"question\" and \"answer\" fields using the following study material.\n\n${text}`;

  try {
    const chat = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
      response_format: { type: 'json_object' } as any,
    });
    const content = chat.choices?.[0]?.message?.content?.trim() || '';
    const parsed = extractJson(content);
    const arr = Array.isArray(parsed.flashcards) ? parsed.flashcards : parsed;
    const cards = Array.isArray(arr) ? arr : [arr];
    return { data: cards as Flashcard[] };
  } catch (err) {
    console.error('generateFlashcardsAI error', err);
    return { error: { message: 'Failed to generate flashcards', status: 500 } };
  }
}

export async function saveFlashcardSet(
  supabase: SupabaseClient,
  userId: string,
  {
    cards,
    material,
    title,
    topicId,
    topicName,
  }: {
    cards: Flashcard[];
    material: any;
    title?: string;
    topicId?: string;
    topicName?: string;
  }
): Promise<ServiceResult<{ set: any; cards: any[] }>> {
  const topicIdToUse = topicId || (material ? material.topic_id : null);
  let nameToUse = topicName;
  if (!nameToUse && topicIdToUse) {
    const { data: tData } = await supabase
      .from('topics')
      .select('name')
      .eq('topic_id', topicIdToUse)
      .maybeSingle();
    nameToUse = tData?.name || null;
  }

  const { data: set, error: setErr } = await supabase
    .from('flashcard_sets')
    .insert({
      user_id: userId,
      topic_id: topicIdToUse,
      topic_name: nameToUse,
      title:
        title ||
        (material ? `${material.title} Flashcards` : 'AI Generated Flashcards'),
      type: 'AI',
    })
    .select()
    .single();

  if (setErr || !set) {
    return { error: { message: 'Failed to create set', status: 500 } };
  }

  const inserts = cards.map((c) => ({
    user_id: userId,
    set_id: set.id,
    question: c.question,
    answer: c.answer,
    topic_name: nameToUse,
    ai_generated: true,
  }));

  const { error: cardErr } = await supabase.from('flashcards').insert(inserts);

  if (cardErr) {
    return { error: { message: 'Failed to save flashcards', status: 500 } };
  }

  await recordFlashcardGeneration(userId, inserts.length, supabase);

  return { data: { set, cards: inserts } };
}