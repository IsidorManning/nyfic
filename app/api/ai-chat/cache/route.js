import { NextResponse } from 'next/server';
import { clearCache } from '@/lib/utils/cache';
import { createServerClientWithToken } from '@/lib/supabaseServerClient';

export async function DELETE(req) {
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/, '');
  if (!token) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createServerClientWithToken(token);
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  await clearCache(user.id, supabase);
  return NextResponse.json({ message: 'Cache cleared' });
}