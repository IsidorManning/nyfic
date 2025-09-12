import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import {
  createFlashcardSet,
  createFlashcard,
} from '@/lib/utils/flashcardUtils';
import { getUserPlan } from '@/lib/utils/subscriptionUtils';
import {
  canAddFlashcardSet,
  getFlashcardCountInSet,
} from '@/lib/utils/quota/flashcardQuota';
import { FLASHCARD_SET_LIMITS, CARDS_PER_SET_LIMITS } from '@/lib/utils/constants';

// POST /api/notion/create-flashcards
// Persist fetched Notion cards as a flashcard set.
export async function POST(req) {
  const body = await req.json();
  const { cards, mapping_id, set_title, sync_cursor, topic_id } = body;

  if (!Array.isArray(cards) || !mapping_id) {
    return NextResponse.json({ error: 'Missing cards or mapping_id' }, { status: 400 });
  }

  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;

  try {
    // Look for an existing flashcard set linked to this Notion mapping
    const { data: existingSet } = await supabase
      .from('flashcard_sets')
      .select('id, type')
      .eq('user_id', user.id)
      .eq('notion_mapping_id', mapping_id)
      .maybeSingle();

    let setId = existingSet?.id;

    if (!setId) {
      const setAllowed = await canAddFlashcardSet(user.id, supabase);
      if (!setAllowed) {
        return NextResponse.json(
          { error: `Free plan allows up to ${FLASHCARD_SET_LIMITS.free} flashcard sets.` },
          { status: 403 }
        );
      }
    }

    // Enforce per-set card limits for free plans
    const plan = await getUserPlan(user.id, supabase);
    const limit = CARDS_PER_SET_LIMITS[plan] ?? CARDS_PER_SET_LIMITS.free;
    if (isFinite(limit)) {
      const currentCount = await getFlashcardCountInSet(setId, supabase);
      if (currentCount + cards.length > limit) {
        return NextResponse.json(
          { error: `Free plan allows up to ${CARDS_PER_SET_LIMITS.free} cards per set.` },
          { status: 403 }
        );
      }
    }

    let topicName = null;
    let topicIdToUse = topic_id || null;

    if (topicIdToUse) {
      const { data: tData } = await supabase
        .from('topics')
        .select('name')
        .eq('topic_id', topicIdToUse)
        .maybeSingle();
      topicName = tData?.name || null;
    } else if (setId) {
      const { data: setData } = await supabase
        .from('flashcard_sets')
        .select('topic_id, topic_name')
        .eq('id', setId)
        .maybeSingle();
      topicIdToUse = setData?.topic_id || null;
      topicName = setData?.topic_name || null;
    }

    if (!setId) {
      const { data: set, error: setErr } = await createFlashcardSet(
        {
          user_id: user.id,
          title: set_title || 'Notion Import',
          topic_id: topicIdToUse,
          topic_name: topicName,
          notion_mapping_id: mapping_id,
          type: 'notion',
        },
        supabase
      );
      if (setErr) throw setErr;
      setId = set.id;
    } else if (existingSet.type !== 'notion') {
      await supabase
        .from('flashcard_sets')
        .update({ type: 'notion' })
        .eq('id', existingSet.id);
    }

    for (const card of cards) {
      await createFlashcard(
        {
          user_id: user.id,
          set_id: setId,
          question: card.front,
          answer: card.back,
          topic_name: topicName,
        },
        supabase
      );
    }

    // Update mapping metadata with sync info
    await supabase
      .from('notion_mappings')
      .update({
        last_synced_at: new Date().toISOString(),
        sync_cursor,
      })
      .eq('id', mapping_id);

    return NextResponse.json({ setId, count: cards.length });
  } catch (err) {
    console.error('notion create-flashcards error', err);
    return NextResponse.json({ error: 'Import failed' }, { status: 500 });
  }
}