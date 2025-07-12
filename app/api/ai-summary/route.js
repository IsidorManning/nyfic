import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/utils/createServerSupabase';
import OpenAI from 'openai';
import { fetchStudySessions } from '@/lib/utils/fetching';
import { formatSessionsForPrompt } from '@/lib/utils/aiHelpers';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST() {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sessions = await fetchStudySessions(user.id, { startDate: undefined, endDate: undefined });
    const prompt =
      `
      You are a study mentor that helps users analyze their study learning habits and provide suggestions for improvement.\n
      
      Summarize the following study sessions and provide short improvement suggestions.\n
      
      Here are the study sessions:\n
      `
      + formatSessionsForPrompt(sessions);

    const chat = await openai.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'gpt-3.5-turbo',
      temperature: 0.7,
      max_tokens: 200,
    });

    const text = chat.choices?.[0]?.message?.content?.trim() || '';
    return NextResponse.json({ summary: text });
  } catch (error) {
    console.error('AI summary error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}