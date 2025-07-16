import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { fetchStudySessions } from '@/lib/utils/fetching';
import { formatSessionsForPrompt } from '@/lib/utils/aiHelpers';
import { createServerClientWithToken } from '@/lib/supabaseServerClient';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Base system prompt for every interaction
const SYSTEM_PROMPT = `
You are a study mentor that helps users analyze their study learning habits 
and provide suggestions for improvement. Reply with inspiring, motivational language.
`.trim();

export async function POST(req) {
  // 1. Authenticate user via bearer token
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/, '');
  if (!token) {
    return NextResponse.json(
      { summary: 'Unauthorized' },
      { status: 401 }
    );
  }

  // 2. Validate session and retrieve user
  const supabase = createServerClientWithToken(token);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json(
      { summary: 'Unauthorized' },
      { status: 401 }
    );
  }

  // 3. Parse incoming message history
  let clientMessages = [];
  try {
    const body = await req.json();
    clientMessages = Array.isArray(body.messages) ? body.messages : [];
  } catch {
    clientMessages = [];
  }

  // 4. Build conversation messages array
  const messages = [{ role: 'system', content: SYSTEM_PROMPT }];

  // 5. Initial prompt: fetch and summarize study sessions
  if (clientMessages.length === 0) {
    const sessions = await fetchStudySessions(user.id, { startDate: undefined, endDate: undefined });
    if (!sessions || sessions.length === 0) {
      return NextResponse.json(
        { summary: 'No study sessions found :-)' },
        { status: 200 }
      );
    }

    const initialPrompt = `
Summarize the following study sessions and provide short improvement suggestions.
Here are the sessions from the last 30 days:
${formatSessionsForPrompt(sessions)}
`.trim();

    messages.push({ role: 'user', content: initialPrompt });
  } else {
    // Follow-up conversation turns
    messages.push(...clientMessages);
  }

  // 6. Call OpenAI chat completion
  const chat = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages,
    temperature: 0.7,
    max_tokens: 200,
  });

  const text = chat.choices?.[0]?.message?.content?.trim() || '';

  // 7. Return JSON with summary field
  return NextResponse.json(
    { summary: text },
    { status: 200 }
  );
}
