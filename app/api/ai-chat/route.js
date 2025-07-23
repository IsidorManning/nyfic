import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { fetchUserData, formatUserDataForPrompt } from '@/lib/utils/userDataAggregator';
import { querySimilarEmbeddings } from '@/lib/utils/embeddingUtils';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { getCache, setCache } from '@/lib/utils/cache';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Base system prompt for every interaction
const SYSTEM_PROMPT = `
You are a study mentor that helps users analyze their study learning habits 
and provide suggestions for improvement. Reply with inspiring, motivational language.
`.trim();

export async function POST(req) {
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json(
      { summary: 'Unauthorized' },
      { status: 401 }
    );
  }
  const { supabase, user } = auth;

  // 3. Parse incoming message history and date range
  let clientMessages = [];
  try {
    const body = await req.json();
    clientMessages = Array.isArray(body.messages) ? body.messages : [];
  } catch {
    clientMessages = [];
  }

  // 4. Build conversation messages array
  const messages = [{ role: 'system', content: SYSTEM_PROMPT }];

  // 5. Initial prompt: fetch and summarize user data
  if (clientMessages.length === 0) {
    // Check for cached summary first
    const cached = getCache(user.id);
    if (cached) {
      return NextResponse.json({ summary: cached }, { status: 200 });
    }
    const data = await fetchUserData(user.id, supabase);
    console.log('Fetched user data:', data);
    if (!data.sessions || data.sessions.length === 0) {
      return NextResponse.json(
        { summary: 'No study sessions found :-)' },
        { status: 200 }
      );
    }
    const initialPrompt = `
      Summarize the following study information and provide short improvement suggestions.
      Here is the user data:
      ${formatUserDataForPrompt(data)}
    `.trim();

    console.log('Initial prompt:', initialPrompt);
    messages.push({ role: 'user', content: initialPrompt });
  } else {
    // Follow-up conversation turns
    messages.push(...clientMessages);
  }

  // 6. Retrieve similar notes/goals for additional context
  const lastUserMsg = clientMessages.at(-1)?.content || '';
  if (lastUserMsg) {
    const similar = await querySimilarEmbeddings(lastUserMsg, user.id, 3, supabase);
    if (similar && similar.length) {
      const context = similar
        .map((e, i) => `${i + 1}. ${e.content}`)
        .join('\n');
      console.log('Similar context found:', context);
      messages.push({
        role: 'system',
        content: `Relevant prior context:\n${context}`,
      });
    }
  }

  console.log('Messages for OpenAI:', messages);

  // 7. Call OpenAI chat completion  
  const chat = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages,
    temperature: 0.7,
    max_tokens: 100,
  });

  const text = chat.choices?.[0]?.message?.content?.trim() || '';

  if (clientMessages.length === 0) {
    setCache(user.id, text);
  }

  // 8. Return JSON with summary field
  return NextResponse.json(
    { summary: text },
    { status: 200 }
  );
}
