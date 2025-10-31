import { NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import {
  getMentorMessageUsage,
  getMentorInsightUsage,
} from '@/lib/utils/quota/mentorQuota';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

export async function GET(req: Request) {
  const auth = await authenticateRequest(req);
  if (!auth.supabase || !auth.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const supabase = auth.supabase as GenericSupabaseClient;
  const user = auth.user as User;
  const messages = await getMentorMessageUsage(user.id, supabase);
  const insights = await getMentorInsightUsage(user.id, supabase);
  return NextResponse.json({ messages, insights });
}
