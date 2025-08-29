import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { createFlashcardSet, createFlashcard } from '@/lib/utils/flashcardUtils';

// POST /api/notion/create-flashcards
// Persist fetched Notion cards as a new flashcard set.
export async function POST(req) {
  const body = await req.json();
  const { cards, mapping_id, set_title, sync_cursor } = body;

  if (!Array.isArray(cards) || !mapping_id) {
    return NextResponse.json({ error: 'Missing cards or mapping_id' }, { status: 400 });
  }

  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;

  try {
    const { data: set, error: setErr } = await createFlashcardSet(
      {
        user_id: user.id,
        title: set_title || 'Notion Import',
      },
      supabase
    );
    if (setErr) throw setErr;

    for (const card of cards) {
      await createFlashcard(
        {
          user_id: user.id,
          set_id: set.id,
          question: card.front,
          answer: card.back,
        },
        supabase
      );
    }

    await supabase
      .from('notion_mappings')
      .update({ last_synced_at: new Date().toISOString(), sync_cursor })
      .eq('id', mapping_id);

    return NextResponse.json({ setId: set.id, count: cards.length });
  } catch (err) {
    console.error('notion create-flashcards error', err);
    return NextResponse.json({ error: 'Import failed' }, { status: 500 });
  }
}
