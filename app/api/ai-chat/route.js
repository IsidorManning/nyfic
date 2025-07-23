import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import {
  getUserSummary,
  retrieveRelevantContext,
} from '@/lib/utils/rag';    // ① import your prefix constant
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { getCache, setCache } from '@/lib/utils/cache';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const SYSTEM_PROMPT = `
You are a study mentor that helps users analyze their study learning habits 
and provide suggestions for improvement. Reply with inspiring, motivational language. 
You will use Markdown formatting to structure your responses,
including headings, bullet points, and other blocks where appropriate.
`.trim();

export async function POST(req) {
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ summary: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;

  // Parse user’s messages
  let clientMessages = [];
  try {
    const body = await req.json();
    clientMessages = Array.isArray(body.messages) ? body.messages : [];
  } catch { }

  // 1. Build the system context
  const messages = [{ role: 'system', content: SYSTEM_PROMPT }];

  // 2. Always inject the rolling summary
  const cacheKey = 'summary-' + user.id;
  let summary = getCache(cacheKey);
  if (!summary) {
    summary = await getUserSummary(user.id, supabase);
    if (summary) setCache(cacheKey, summary);
  }
  if (!summary) {
    // No data at all
    return NextResponse.json(
      { summary: 'No study sessions found :-)' },
      { status: 200 }
    );
  }
  messages.push({
    role: 'system',
    content: `User profile summary:\n${summary}`
  });
  console.log('User summary:', summary);

  // 3. Append any existing user/assistant messages
  if (clientMessages.length > 0) {
    messages.push(...clientMessages);

    // 4 Retrieve RAG context for the last user turn
    const last = clientMessages.at(-1).content;
    const context = await retrieveRelevantContext(user.id, last, 3, supabase);
    if (context) {
      messages.push({
        role: 'system',
        content: `Relevant prior context:\n${context}`
      });
    }
    console.log('RAG context:', context);
  }

  // 5. Call the LLM
  const chat = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages,
    temperature: 0.7,
    max_tokens: 200
  });

  const text = chat.choices?.[0]?.message?.content?.trim() || '';

  // 6. Return the model’s reply
  return NextResponse.json({ summary: text }, { status: 200 });
}
