import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { handleEmbeddingUpdate } from '@/lib/utils/embeddingUtils';

export async function POST(req) {
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;
  let body = {};
  try {
    body = await req.json();
  } catch { }
  const { action = 'upsert', table, record } = body;
  if (!table || !record) {
    return NextResponse.json({ error: 'Missing params' }, { status: 400 });
  }
  try {
    await handleEmbeddingUpdate(action, table, { ...record, user_id: user.id }, supabase);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('update-embeddings error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}