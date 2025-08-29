import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { saveMapping, deleteMapping, getNotionCredentials } from '@/lib/utils/notionUtils';

// POST /api/notion/save-mapping
// Persists a mapping between Notion properties and flashcard fronts/backs.
export async function POST(req) {
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;

  // Parse mapping information from request body.
  const body = await req.json();
  const { source_id, source_type, front_prop, back_prop, bidirectional } = body;
  if (!source_id || !source_type || !front_prop || !back_prop) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }

  // Include workspace reference for multi-workspace support.
  const { data: cred } = await getNotionCredentials(user.id, supabase);
  const mappingData = {
    source_id,
    source_type,
    front_prop,
    back_prop,
    bidirectional: !!bidirectional,
    workspace_id: cred?.workspace_id,
  };
  const { data, error } = await saveMapping(user.id, mappingData, supabase);
  if (error) {
    return NextResponse.json({ error: 'Failed to save mapping' }, { status: 500 });
  }
  return NextResponse.json({ mapping: data });
}

// DELETE /api/notion/save-mapping?id=
// Removes a previously saved mapping for the authenticated user.
export async function DELETE(req) {
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  }
  const { error } = await deleteMapping(user.id, id, supabase);
  if (error) {
    return NextResponse.json({ error: 'Failed to delete mapping' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}