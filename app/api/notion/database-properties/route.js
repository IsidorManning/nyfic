import { NextResponse } from 'next/server';
import { Client } from '@notionhq/client';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { getNotionCredentials, updateCredentialStatus } from '@/lib/utils/notionUtils';

// GET /api/notion/database-properties
// Returns the property keys for a specific Notion database.
export async function GET(req) {
  // Parse and validate the database ID from the query string.
  const { searchParams } = new URL(req.url);
  const database_id = searchParams.get('database_id');
  if (!database_id) {
    return NextResponse.json({ error: 'Missing database_id' }, { status: 400 });
  }

  // Ensure the caller is authenticated and fetch their stored credential.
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
    // Use the stored token to request the database schema from Notion.
    const notion = new Client({ auth: cred.access_token });
    const db = await notion.databases.retrieve({ database_id });
    // Extract just the property names for the client to display.
    const properties = Object.keys(db.properties || {});

    // Record that this credential was successfully used.
    await updateCredentialStatus(
      cred.id,
      { last_success_at: new Date().toISOString(), last_error: null, disabled: false },
      supabase
    );
    return NextResponse.json({ properties });
  } catch (err) {
    console.error('get database properties error', err);
    const status = err.status || 500;
    if ([401, 403].includes(status)) {
      // If Notion says the token is invalid, flag the credential as disabled.
      await updateCredentialStatus(cred.id, { last_error: String(status), disabled: true }, supabase);
    }
    return NextResponse.json({ error: 'Failed to fetch properties' }, { status: 500 });
  }
}