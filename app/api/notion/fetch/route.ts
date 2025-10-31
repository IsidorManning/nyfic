import { NextResponse } from 'next/server';
import { Client } from '@notionhq/client';
import crypto from 'crypto';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { getNotionCredentials, updateCredentialStatus } from '@/lib/utils/notionUtils';

type GenericSupabaseClient = SupabaseClient<any, any, any>;

type NotionPropertyValue = {
  type: string;
  title?: Array<{ plain_text: string }>;
  rich_text?: Array<{ plain_text: string }>;
  number?: number;
  select?: { name?: string } | null;
  multi_select?: Array<{ name?: string }>;
  date?: { start?: string | null } | null;
  formula?: { string?: string | null; number?: number | null } | null;
  rollup?: { array?: NotionPropertyValue[]; number?: number | null } | null;
  relation?: Array<{ id: string }>;
  [key: string]: unknown;
} | null;

type QueryParams = Parameters<Client['databases']['query']>[0];

type NotionError = {
  status?: number;
  body?: Record<string, unknown>;
  headers?: Record<string, string>;
};

const extract = (prop: NotionPropertyValue): string => {
  if (!prop) return '';
  switch (prop.type) {
    case 'title':
      return (prop.title || []).map((t) => t.plain_text).join('');
    case 'rich_text':
      return (prop.rich_text || []).map((t) => t.plain_text).join('');
    case 'number':
      return String(prop.number ?? '');
    case 'select':
      return prop.select?.name || '';
    case 'multi_select':
      return (prop.multi_select || []).map((s) => s.name).join(', ');
    case 'date':
      return prop.date?.start || '';
    case 'formula':
      return prop.formula?.string || String(prop.formula?.number ?? '');
    case 'rollup':
      return Array.isArray(prop.rollup?.array)
        ? prop.rollup!.array!.map((r) => extract(r)).join(', ')
        : String(prop.rollup?.number ?? '');
    case 'relation':
      return (prop.relation || []).map((r) => r.id).join(', ');
    default:
      return '';
  }
};

const queryWithBackoff = async (client: Client, params: QueryParams) => {
  let delay = 1000;
  while (true) {
    try {
      return await client.databases.query(params);
    } catch (error) {
      const err = error as NotionError;
      if (err.status === 429) {
        const retrySeconds = parseInt(
          String(
            err.body?.['retry_after'] || err.headers?.['retry-after'] || delay / 1000
          ),
          10
        );
        await new Promise((resolve) => setTimeout(resolve, retrySeconds * 1000));
        delay *= 2;
      } else {
        throw error;
      }
    }
  }
};

type FetchBody = {
  database_id?: string;
  mapping_id?: string;
};

type NotionMapping = {
  id: string;
  user_id: string;
  front_prop: string;
  back_prop: string;
  last_synced_at?: string | null;
  [key: string]: unknown;
};

type NotionRow = {
  properties: Record<string, NotionPropertyValue>;
  last_edited_time?: string;
};

export async function POST(req: Request) {
  const body = (await req.json()) as FetchBody;
  const { database_id, mapping_id } = body;

  if (!database_id || !mapping_id) {
    return NextResponse.json({ error: 'Missing database_id or mapping_id' }, { status: 400 });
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
  const { data: mapping, error: mapErr } = await supabase
    .from('notion_mappings')
    .select('*')
    .eq('user_id', user.id)
    .eq('id', mapping_id)
    .maybeSingle<NotionMapping>();
  if (mapErr || !mapping) {
    return NextResponse.json({ error: 'Mapping not found' }, { status: 400 });
  }

  try {
    const notion = new Client({ auth: cred.access_token });
    let cursor: string | undefined;
    const rows: NotionRow[] = [];

    const filterParams: Partial<QueryParams> = mapping.last_synced_at
      ? {
          filter: {
            timestamp: 'last_edited_time' as const,
            last_edited_time: { after: mapping.last_synced_at },
          },
        }
      : {};
    let maxEdited = mapping.last_synced_at ?? null;

    do {
      const queryParams: QueryParams = {
        database_id,
        ...(cursor ? { start_cursor: cursor } : {}),
        ...filterParams,
      };
      const res = await queryWithBackoff(notion, queryParams);
      rows.push(...(res.results as NotionRow[]));
      cursor = res.has_more ? res.next_cursor ?? undefined : undefined;
      for (const r of res.results as NotionRow[]) {
        const edited = r.last_edited_time ?? null;
        if (!maxEdited || (edited && edited > maxEdited)) maxEdited = edited;
      }
    } while (cursor);

    const seen = new Set<string>();
    const cards: Array<{ front: string; back: string }> = [];
    let skipped = 0;
    for (const row of rows) {
      const front = extract(row.properties?.[mapping.front_prop] ?? null);
      const back = extract(row.properties?.[mapping.back_prop] ?? null);
      if (!front || !back) {
        skipped++;
        continue;
      }
      const fingerprint = crypto
        .createHash('sha256')
        .update(front + '\u0000' + back)
        .digest('hex');
      if (seen.has(fingerprint)) {
        skipped++;
        continue;
      }
      seen.add(fingerprint);
      cards.push({ front, back });
    }

    await updateCredentialStatus(
      cred.id,
      { last_success_at: new Date().toISOString(), last_error: null, disabled: false },
      supabase
    );

    return NextResponse.json({ cards, skipped, sync_cursor: maxEdited });
  } catch (error) {
    console.error('notion fetch error', error);
    const status = (error as NotionError).status || 500;
    if ([401, 403].includes(status)) {
      await updateCredentialStatus(cred.id, { last_error: String(status), disabled: true }, supabase);
    }
    return NextResponse.json({ error: 'Fetch failed' }, { status: 500 });
  }
}
