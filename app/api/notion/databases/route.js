import { NextResponse } from 'next/server';
import { Client } from '@notionhq/client';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { getNotionCredentials, updateCredentialStatus } from '@/lib/utils/notionUtils';

// GET /api/notion/databases
// Lists all databases visible to the connected Notion token.
export async function GET(req) {
  // Authenticate request and load user credential.
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;
  const { data: cred } = await getNotionCredentials(user.id, supabase);
  if (!cred || cred.disabled) {
    return NextResponse.json({ error: 'Notion not connected' }, { status: 400 });
  }

  try {
    // Query Notion's search endpoint for databases accessible by this token.
    const notion = new Client({ auth: cred.access_token });
    const search = await notion.search({
      filter: { property: 'object', value: 'database' },
      page_size: 100,
    });
    // Map results to a lightweight shape for the client.
    const databases = search.results.map((db) => ({
      id: db.id,
      title: db.title?.[0]?.plain_text || 'Untitled',
    }));

    // Record that token use was successful.
    await updateCredentialStatus(
      cred.id,
      { last_success_at: new Date().toISOString(), last_error: null, disabled: false },
      supabase
    );
    return NextResponse.json({ databases });
  } catch (err) {
    console.error('list databases error', err);
    const status = err.status || 500;
    if ([401, 403].includes(status)) {
      // Disable credential if Notion reports auth issues.
      await updateCredentialStatus(cred.id, { last_error: String(status), disabled: true }, supabase);
    }
    return NextResponse.json({ error: 'Failed to list databases' }, { status: 500 });
  }
}