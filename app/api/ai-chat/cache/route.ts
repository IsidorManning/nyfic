import { NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { clearCache } from '@/lib/utils/cache';
import { createServerClientWithToken } from '@/lib/supabaseServerClient';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

export async function DELETE(req: Request) {
  const authHeader = req.headers.get('authorization') ?? '';
  const token = authHeader.replace(/^Bearer\s+/, '');
  if (!token) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createServerClientWithToken(token) as GenericSupabaseClient;
  const { data, error } = await supabase.auth.getUser();
  const user = (data?.user ?? null) as User | null;
  if (error || !user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  await clearCache(user.id, supabase);
  return NextResponse.json({ message: 'Cache cleared' });
}
