import { NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { handleEmbeddingUpdate } from '@/lib/server/embeddingUtils';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

type UpdateEmbeddingsBody = {
  action?: string;
  table?: string;
  record?: Record<string, unknown>;
};

export async function POST(req: Request) {
  const auth = await authenticateRequest(req);
  if (!auth.supabase || !auth.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const supabase = auth.supabase as GenericSupabaseClient;
  const user = auth.user as User;

  let body: UpdateEmbeddingsBody;
  try {
    body = (await req.json()) as UpdateEmbeddingsBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { action = 'upsert', table, record } = body;
  if (!table || !record || typeof record !== 'object') {
    return NextResponse.json({ error: 'Missing or invalid table/record' }, { status: 400 });
  }

  let plan = 'free';
  try {
    const { data: subscription, error: planError } = await supabase
      .from('subscriptions')
      .select('plan')
      .eq('user_id', user.id)
      .maybeSingle<{ plan?: string }>();
    if (planError && (planError as { code?: string }).code !== 'PGRST116') {
      console.error('[/api/update-embeddings] failed to fetch plan:', planError);
    } else if (subscription?.plan) {
      plan = subscription.plan;
    }
  } catch (planErr) {
    console.error('[/api/update-embeddings] unexpected plan lookup error:', planErr);
  }

  if (plan !== 'pro' && action !== 'delete') {
    console.log("skpigging embedding update: user plan isn't pro");
    return NextResponse.json({ success: true, skipped: 'plan_not_pro' }, { status: 200 });
  }

  try {
    await handleEmbeddingUpdate(action, table, { ...record, user_id: user.id }, supabase);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('[/api/update-embeddings] handleEmbeddingUpdate error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
