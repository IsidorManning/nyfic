import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import pdfParse from 'pdf-parse';
import { createServerSupabase } from '@/lib/utils/createServerSupabase';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req) {
  try {
    const supabase = await createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { materialId, numCards = 5 } = await req.json();
    if (!materialId) {
      return NextResponse.json({ error: 'Missing materialId' }, { status: 400 });
    }

    const { data: material, error: matErr } = await supabase
      .from('materials')
      .select('*')
      .eq('id', materialId)
      .single();

    if (matErr || !material || material.user_id !== user.id) {
      return NextResponse.json({ error: 'Material not found' }, { status: 404 });
    }

    if (material.file_type !== 'pdf') {
      return NextResponse.json({ error: 'Only PDF materials are supported' }, { status: 400 });
    }

    const res = await fetch(material.file_url);
    if (!res.ok) {
      return NextResponse.json({ error: 'Failed to fetch material' }, { status: 500 });
    }
    const buffer = Buffer.from(await res.arrayBuffer());
    const pdfData = await pdfParse(buffer);
    const text = (pdfData.text || '').slice(0, 8000);

    const prompt = `Create ${numCards} flashcards in JSON format using the following study material. The output should be an array of objects with \"question\" and \"answer\" fields.\n\n${text}`;

    const chat = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
      max_tokens: 800,
    });

    const content = chat.choices?.[0]?.message?.content?.trim() || '';
    let cards;
    try {
      cards = JSON.parse(content);
    } catch (e) {
      return NextResponse.json({ error: 'Failed to parse AI response' }, { status: 500 });
    }

    const { data: set, error: setErr } = await supabase
      .from('flashcard_sets')
      .insert({
        user_id: user.id,
        topic_id: material.topic_id,
        title: `${material.title} Flashcards`,
      })
      .select()
      .single();

    if (setErr || !set) {
      return NextResponse.json({ error: 'Failed to create set' }, { status: 500 });
    }

    const inserts = cards.map((c) => ({
      set_id: set.id,
      question: c.question,
      answer: c.answer,
    }));

    const { error: cardErr } = await supabase.from('flashcards').insert(inserts);
    if (cardErr) {
      return NextResponse.json({ error: 'Failed to save flashcards' }, { status: 500 });
    }

    return NextResponse.json({ set, cards: inserts });
  } catch (err) {
    console.error('generate flashcards error', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}