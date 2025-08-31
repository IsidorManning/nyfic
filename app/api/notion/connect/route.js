import { NextResponse } from 'next/server';
import { Client } from '@notionhq/client';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { saveNotionCredentials, deleteNotionCredentials } from '@/lib/utils/notionUtils';

// POST /api/notion/connect
// Validates a provided Notion token or OAuth code and stores the workspace credential.
export async function POST(req) {
  // Ensure the request is authenticated via Supabase session.
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;

  // Body can contain a raw token or an OAuth authorization code.
  const { token, code, redirectUri } = await req.json();

  let accessToken = token; // final Notion access token
  let meta = {}; // workspace metadata to persist

  // If we received an authorization code instead of a token,
  // exchange it for a token using Notion's OAuth endpoint.
  if (!accessToken && code) {
    try {
      const res = await fetch('https://api.notion.com/v1/oauth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
          client_id: process.env.NOTION_CLIENT_ID,
          client_secret: process.env.NOTION_CLIENT_SECRET,
        }),
      });
      if (!res.ok) {
        // Bubble up any OAuth error back to the client.
        const err = await res.json();
        return NextResponse.json({ error: err.error || 'OAuth exchange failed' }, { status: 400 });
      }
      const json = await res.json();
      accessToken = json.access_token;
      // Capture workspace metadata for display and future reference.
      meta = { id: json.workspace_id, name: json.workspace_name, bot_id: json.bot_id, scope: json.scope };
    } catch (err) {
      console.error('Notion OAuth exchange error', err);
      return NextResponse.json({ error: 'OAuth exchange failed' }, { status: 400 });
    }
  }

  // If no token could be determined, exit early.
  if (!accessToken) {
    return NextResponse.json({ error: 'Missing token' }, { status: 400 });
  }

  try {
    // Instantiate Notion client with the token to verify it works and fetch workspace info.
    const notion = new Client({ auth: accessToken });
    if (!meta.id) {
      // When a raw token is provided we still need workspace identifiers.
      const info = await notion.users.me();
      // The response nests workspace details under the `bot` key for integration
      // tokens. Normalize these fields so we store meaningful metadata.
      meta = {
        id: info.bot?.workspace_id || info.workspace_id || null,
        name: info.bot?.workspace_name || info.workspace_name || null,
        bot_id: info.id,
      };
    }

    // Save credential in Supabase, encrypting the token via notionUtils.
    const { data, error } = await saveNotionCredentials(user.id, accessToken, meta, supabase);
    if (error) throw error;
    return NextResponse.json({ credential: data });
  } catch (err) {
    console.error('Notion connect error', err);
    // Treat any failure as a bad token and report to client.
    return NextResponse.json({ error: 'Invalid Notion token' }, { status: 400 });
  }
}

// DELETE /api/notion/connect
// Removes all stored Notion credentials for the authenticated user.
export async function DELETE(req) {
  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;
  const { error } = await deleteNotionCredentials(user.id, supabase);
  if (error) {
    return NextResponse.json({ error: 'Failed to disconnect' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}