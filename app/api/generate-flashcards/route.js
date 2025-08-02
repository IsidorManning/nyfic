import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { extractJson } from '@/lib/utils/aiHelpers';
import { canGenerateFlashcards, recordFlashcardGeneration } from '@/lib/utils/subscriptionUtils';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req) {
  try {
    const auth = await authenticateRequest(req);
    if (auth.error) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { supabase, user } = auth;

    const {
      materialId,
      numCards = 5,
      difficulty = 'medium',
      title,
      topicId,
      topicName,
    } = await req.json();

    // `canGenerateFlashcards` counts cards created since the first day of the
    // current month. The quota resets automatically when a new month starts.
    const allowed = await canGenerateFlashcards(user.id, numCards, supabase);
    if (!allowed) {
      return NextResponse.json({ error: 'Flashcard limit reached' }, { status: 403 });
    }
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

    // Download the PDF using Supabase storage to avoid cross-origin issues
    const pathMatch = /\/materials\/(.+)$/.exec(new URL(material.file_url).pathname);
    const filePath = pathMatch ? pathMatch[1] : null;
    if (!filePath) {
      return NextResponse.json({ error: 'Invalid material URL' }, { status: 500 });
    }

    const { data: fileData, error: fetchErr } = await supabase.storage
      .from('materials')
      .download(filePath);

    if (fetchErr || !fileData) {
      return NextResponse.json({ error: 'Failed to fetch material' }, { status: 500 });
    }
    const buffer = Buffer.from(await fileData.arrayBuffer());

    const pdfData = await pdfParse(buffer);
    const text = (pdfData.text || '').slice(0, 8000);

    const prompt = `Create ${numCards} ${difficulty} difficulty flashcards in JSON format using the following study material. 
    The output should be an array of objects with \"question\" and \"answer\" fields.
    \n\n${text}`;

    const chat = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
      response_format: { type: 'json_object' },
    });
    const content = chat.choices?.[0]?.message?.content?.trim() || '';
    let cards;
    try {
      const parsed = extractJson(content);
      const arr = Array.isArray(parsed.flashcards) ? parsed.flashcards : parsed;
      cards = Array.isArray(arr) ? arr : [arr];
    } catch (e) {
      console.error('parse error', content);
      return NextResponse.json({ error: 'Failed to parse AI response' }, { status: 500 });
    }

    const topicIdToUse = topicId || material.topic_id;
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
        user_id: user.id,
        topic_id: topicIdToUse,
        topic_name: nameToUse,
        title: title || `${material.title} Flashcards`,
      })
      .select()
      .single();

    if (setErr || !set) {
      return NextResponse.json({ error: 'Failed to create set' }, { status: 500 });
    }

    const inserts = cards.map((c) => ({
      user_id: user.id,
      set_id: set.id,
      question: c.question,
      answer: c.answer,
      topic_name: nameToUse,
      ai_generated: true,
    }));

    const { error: cardErr } = await supabase
      .from('flashcards')
      .insert(inserts);

    if (cardErr) {
      return NextResponse.json({ error: 'Failed to save flashcards' }, { status: 500 });
    }

    await recordFlashcardGeneration(user.id, inserts.length, supabase);

    return NextResponse.json({ set, cards: inserts });
  } catch (err) {
    console.error('generate flashcards error', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}