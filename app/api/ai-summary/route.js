import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import OpenAI from 'openai';
import { fetchStudySessions } from '@/lib/utils/fetching';
import { formatSessionsForPrompt } from '@/lib/utils/aiHelpers';
import { createServerClientWithToken } from '@/lib/supabaseServerClient';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req) {
  // 1. Pull the bearer token out of the header
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/, '');

  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 2. Init the *regular* Supabase client with that token
  const supabase = createServerClientWithToken(token);

  // 3. Now getUser() will actually validate that token
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error('Supabase auth error:', authError);
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 4. Your AI logic
  const sessions = await fetchStudySessions(user.id, {
    startDate: undefined,
    endDate: undefined,
  });

  if (!sessions || sessions.length === 0) {
    return NextResponse.json({ summary: 'No study sessions found :-)' });
  }

  const prompt = `
  You are a study mentor that helps users analyze their study learning habits and provide suggestions for improvement.
  Summarize the following study sessions and provide short improvement suggestions.
  Reply with an inspiring language that motivatives the user to keep being curious and keep learning.
  
  Here are the study sessions:
  ${formatSessionsForPrompt(sessions)}
  `;

  const chat = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 200,
  });

  const text = chat.choices?.[0]?.message?.content?.trim() || '';
  return NextResponse.json({ summary: text });
}