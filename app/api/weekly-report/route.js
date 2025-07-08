import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/utils/createServerSupabase';
import OpenAI from 'openai';
import { fetchWeeklySummary } from '@/lib/utils/fetching';
import { buildWeeklyRecapPrompt } from '@/lib/utils/aiHelpers';
import { supabase as client } from '@/lib/supabaseClient';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST() {
  try {
    const supabase = createServerSupabase();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const summary = await fetchWeeklySummary(user.id);
    const prompt = buildWeeklyRecapPrompt(summary);

    const chat = await openai.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'gpt-3.5-turbo',
      temperature: 0.7,
      max_tokens: 250,
    });
    const text = chat.choices?.[0]?.message?.content?.trim() || '';

    // store recap in optional table
    await client
      .from('weekly_recaps')
      .insert({ user_id: user.id, recap_text: text })
      .select();

    return NextResponse.json({ recap: text });
  } catch (error) {
    console.error('Weekly recap error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}