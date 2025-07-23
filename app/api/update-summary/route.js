import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { updateUserSummary } from '@/lib/server/rag';

export async function POST(req) {
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;
  let data = {};
  try {
    data = await req.json();
  } catch {
    data = {};
  }
  const summary = await updateUserSummary(user.id, data, supabase);
  return NextResponse.json({ summary });
}