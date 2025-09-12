import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import {
  validateFlashcardRequest,
  fetchMaterialAndText,
  generateFlashcardsAI,
  saveFlashcardSet,
} from '@/lib/services/flashcards';

export async function POST(req) {
  try {
    const auth = await authenticateRequest(req);
    if (auth.error) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { supabase, user } = auth;

    const body = await req.json();
    const { data: validated, error: valErr } = await validateFlashcardRequest(
      body,
      user.id,
      supabase
    );
    if (valErr) {
      return NextResponse.json({ error: valErr.message }, { status: valErr.status });
    }

    const { data: matData, error: matErr } = await fetchMaterialAndText(
      validated.materialId,
      supabase,
      user.id
    );
    if (matErr) {
      return NextResponse.json({ error: matErr.message }, { status: matErr.status });
    }

    const { data: cards, error: genErr } = await generateFlashcardsAI(matData.text, validated);
    if (genErr) {
      return NextResponse.json({ error: genErr.message }, { status: genErr.status });
    }

    const { data: result, error: saveErr } = await saveFlashcardSet(supabase, user.id, {
      cards,
      material: matData.material,
      title: validated.title,
      topicId: validated.topicId,
      topicName: validated.topicName,
    });
    if (saveErr) {
      return NextResponse.json({ error: saveErr.message }, { status: saveErr.status });
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error('generate flashcards error', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}