import { NextResponse } from 'next/server';
import { Client } from '@notionhq/client';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { getNotionCredentials, updateCredentialStatus } from '@/lib/utils/notionUtils';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

type NotionError = {
  status?: number;
};

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const databaseId = searchParams.get('database_id');
  if (!databaseId) {
    return NextResponse.json({ error: 'Missing database_id' }, { status: 400 });
  }

  const auth = await authenticateRequest(req);
  if (!auth.supabase || !auth.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const supabase = auth.supabase as GenericSupabaseClient;
  const user = auth.user as User;
  const { data: cred } = await getNotionCredentials(user.id, supabase);
  if (!cred || cred.disabled) {
    return NextResponse.json({ error: 'Notion not connected' }, { status: 400 });
  }

  try {
    const notion = new Client({ auth: cred.access_token });
    const db = await notion.databases.retrieve({ database_id: databaseId });
    const properties = Object.keys(db.properties || {});

    await updateCredentialStatus(
      cred.id,
      { last_success_at: new Date().toISOString(), last_error: null, disabled: false },
      supabase
    );
    return NextResponse.json({ properties });
  } catch (err) {
    console.error('get database properties error', err);
    const status = (err as NotionError).status || 500;
    if ([401, 403].includes(status)) {
      await updateCredentialStatus(cred.id, { last_error: String(status), disabled: true }, supabase);
    }
    return NextResponse.json({ error: 'Failed to fetch properties' }, { status: 500 });
  }
}
