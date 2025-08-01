import { NextResponse } from 'next/server';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { getMentorMessageUsage } from '@/lib/utils/subscriptionUtils';

export async function GET(req) {
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;
  const usage = await getMentorMessageUsage(user.id, supabase);
  console.log(usage)
  return NextResponse.json(usage);
}