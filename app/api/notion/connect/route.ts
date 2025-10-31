import { NextResponse } from 'next/server';
import { Client } from '@notionhq/client';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { saveNotionCredentials, deleteNotionCredentials } from '@/lib/utils/notionUtils';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

type WorkspaceMeta = {
  id?: string | null | undefined;
  name?: string | null | undefined;
  bot_id?: string | null | undefined;
  scope?: string | null | undefined;
};

type ConnectBody = {
  token?: string;
  code?: string;
  redirectUri?: string;
};

// POST /api/notion/connect
// Validates a provided Notion token or OAuth code and stores the workspace credential.
export async function POST(req: Request) {
  const auth = await authenticateRequest(req);
  if (!auth.supabase || !auth.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const supabase = auth.supabase as GenericSupabaseClient;
  const user = auth.user as User;

  const { token, code, redirectUri } = (await req.json()) as ConnectBody;

  let accessToken: string | undefined = token;
  let meta: WorkspaceMeta = {};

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
        const err = (await res.json()) as { error?: string };
        return NextResponse.json({ error: err.error || 'OAuth exchange failed' }, { status: 400 });
      }
      const json = (await res.json()) as {
        access_token: string;
        workspace_id?: string | null;
        workspace_name?: string | null;
        bot_id?: string | null;
        scope?: string | null;
      };
      accessToken = json.access_token;
      meta = { id: json.workspace_id, name: json.workspace_name, bot_id: json.bot_id, scope: json.scope };
    } catch (err) {
      console.error('Notion OAuth exchange error', err);
      return NextResponse.json({ error: 'OAuth exchange failed' }, { status: 400 });
    }
  }

  if (!accessToken) {
    return NextResponse.json({ error: 'Missing token' }, { status: 400 });
  }

  try {
    const notion = new Client({ auth: accessToken });
    if (!meta.id) {
      const info = (await notion.users.me({})) as any;
      meta = {
        id: info.bot?.workspace_id || info.workspace_id || null,
        name: info.bot?.workspace_name || info.workspace_name || null,
        bot_id: info.id,
      };
    }

    const { data, error } = await saveNotionCredentials(user.id, accessToken, meta, supabase);
    if (error) throw error;
    return NextResponse.json({ credential: data });
  } catch (err) {
    console.error('Notion connect error', err);
    return NextResponse.json({ error: 'Invalid Notion token' }, { status: 400 });
  }
}

// DELETE /api/notion/connect
// Removes all stored Notion credentials for the authenticated user.
export async function DELETE(req: Request) {
  const auth = await authenticateRequest(req);
  if (!auth.supabase || !auth.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const supabase = auth.supabase as GenericSupabaseClient;
  const user = auth.user as User;
  const { error } = await deleteNotionCredentials(user.id, supabase);
  if (error) {
    return NextResponse.json({ error: 'Failed to disconnect' }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
