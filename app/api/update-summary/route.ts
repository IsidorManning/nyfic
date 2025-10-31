import { NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { updateUserSummary } from '@/lib/server/rag';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

type SummaryPayload = Record<string, unknown>;

export async function POST(req: Request) {
  const auth = await authenticateRequest(req);
  if (!auth.supabase || !auth.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const supabase = auth.supabase as GenericSupabaseClient;
  const user = auth.user as User;

  let data: SummaryPayload = {};
  try {
    data = (await req.json()) as SummaryPayload;
  } catch {
    data = {};
  }
  const summary = await updateUserSummary(user.id, data, supabase);
  return NextResponse.json({ summary });
}
