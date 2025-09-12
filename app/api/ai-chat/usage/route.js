import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import {
  getMentorMessageUsage,
  getMentorInsightUsage,
} from '@/lib/utils/quota/mentorQuota';

export async function GET(req) {
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;
  const messages = await getMentorMessageUsage(user.id, supabase);
  const insights = await getMentorInsightUsage(user.id, supabase);
  return NextResponse.json({ messages, insights });
}