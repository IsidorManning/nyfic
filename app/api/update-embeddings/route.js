// app/api/update-embeddings/route.js
import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { handleEmbeddingUpdate } from '@/lib/server/embeddingUtils';

export async function POST(req) {
  // 1. Authenticate and get Supabase client with JWT
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;

  // 2. Parse and validate request body
  let body;
  try {
    body = await req.json();
  } catch (err) {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { action = 'upsert', table, record } = body;
  if (!table || !record || typeof record !== 'object') {
    return NextResponse.json({ error: 'Missing or invalid table/record' }, { status: 400 });
  }

  // 3. Perform the embedding update or delete
  try {
    // Ensure record.user_id matches the authenticated user
    await handleEmbeddingUpdate(
      action,
      table,
      { ...record, user_id: user.id },
      supabase
    );
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('[/api/update-embeddings] handleEmbeddingUpdate error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
