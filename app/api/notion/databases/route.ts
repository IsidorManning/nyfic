import { NextResponse } from 'next/server';
import { Client } from '@notionhq/client';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { getNotionCredentials, updateCredentialStatus } from '@/lib/utils/notionUtils';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

type NotionError = {
  status?: number;
};

type NotionDatabase = {
  id: string;
  title?: Array<{ plain_text?: string }>;
};

export async function GET(req: Request) {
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
    const search = await notion.search({
      filter: { property: 'object', value: 'database' },
      page_size: 100,
    });
    const databases = search.results.map((db) => {
      const database = db as NotionDatabase;
      return {
        id: database.id,
        title: database.title?.[0]?.plain_text || 'Untitled',
      };
    });

    await updateCredentialStatus(
      cred.id,
      { last_success_at: new Date().toISOString(), last_error: null, disabled: false },
      supabase
    );
    return NextResponse.json({ databases });
  } catch (err) {
    console.error('list databases error', err);
    const status = (err as NotionError).status || 500;
    if ([401, 403].includes(status)) {
      await updateCredentialStatus(cred.id, { last_error: String(status), disabled: true }, supabase);
    }
    return NextResponse.json({ error: 'Failed to list databases' }, { status: 500 });
  }
}
