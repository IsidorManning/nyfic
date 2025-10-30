import { NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { saveMapping, deleteMapping, getNotionCredentials } from '@/lib/utils/notionUtils';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

type SaveMappingBody = {
  source_id?: string;
  source_type?: string;
  front_prop?: string;
  back_prop?: string;
  bidirectional?: boolean;
};

// POST /api/notion/save-mapping
// Persists a mapping between Notion properties and flashcard fronts/backs.
export async function POST(req: Request) {
  const auth = await authenticateRequest(req);
  if (!auth.supabase || !auth.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const supabase = auth.supabase as GenericSupabaseClient;
  const user = auth.user as User;

  const body = (await req.json()) as SaveMappingBody;
  const { source_id, source_type, front_prop, back_prop, bidirectional } = body;
  if (!source_id || !source_type || !front_prop || !back_prop) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }

  const { data: cred } = await getNotionCredentials(user.id, supabase);
  const mappingData = {
    source_id,
    source_type,
    front_prop,
    back_prop,
    bidirectional: Boolean(bidirectional),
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
export async function DELETE(req: Request) {
  const auth = await authenticateRequest(req);
  if (!auth.supabase || !auth.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const supabase = auth.supabase as GenericSupabaseClient;
  const user = auth.user as User;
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
