import { NextResponse } from 'next/server';
import { Client } from '@notionhq/client';
import crypto from 'crypto';
import { authenticateRequest } from '@/lib/supabaseServerClient';
import { getNotionCredentials, updateCredentialStatus } from '@/lib/utils/notionUtils';

// Convert various Notion property types to plain strings we can store as flashcard text.
function extract(prop) {
  if (!prop) return '';
  switch (prop.type) {
    case 'title':
      return prop.title.map((t) => t.plain_text).join('');
    case 'rich_text':
      return prop.rich_text.map((t) => t.plain_text).join('');
    case 'number':
      return String(prop.number);
    case 'select':
      return prop.select?.name || '';
    case 'multi_select':
      return (prop.multi_select || []).map((s) => s.name).join(', ');
    case 'date':
      return prop.date?.start || '';
    case 'formula':
      return prop.formula?.string || String(prop.formula?.number || '');
    case 'rollup':
      return Array.isArray(prop.rollup?.array)
        ? prop.rollup.array.map((r) => extract(r)).join(', ')
        : String(prop.rollup?.number || '');
    case 'relation':
      return (prop.relation || []).map((r) => r.id).join(', ');
    default:
      return '';
  }
}

// Query Notion with exponential backoff when hitting rate limits.
async function queryWithBackoff(client, params) {
  let delay = 1000;
  while (true) {
    try {
      return await client.databases.query(params);
    } catch (err) {
      if (err.status === 429) {
        const retry = parseInt(
          err.body?.['retry_after'] || err.headers?.['retry-after'] || delay / 1000,
          10
        );
        await new Promise((r) => setTimeout(r, retry * 1000));
        delay *= 2;
      } else {
        throw err;
      }
    }
  }
}

// POST /api/notion/fetch
// Fetch rows from a Notion database and return potential flashcard content.
export async function POST(req) {
  const body = await req.json();
  const { database_id, mapping_id } = body;

  if (!database_id || !mapping_id) {
    return NextResponse.json({ error: 'Missing database_id or mapping_id' }, { status: 400 });
  }

  const auth = await authenticateRequest(req);
  if (auth.error) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { supabase, user } = auth;
  const { data: cred } = await getNotionCredentials(user.id, supabase);
  if (!cred || cred.disabled) {
    return NextResponse.json({ error: 'Notion not connected' }, { status: 400 });
  }
  const { data: mapping, error: mapErr } = await supabase
    .from('notion_mappings')
    .select('*')
    .eq('user_id', user.id)
    .eq('id', mapping_id)
    .maybeSingle();
  if (mapErr || !mapping) {
    return NextResponse.json({ error: 'Mapping not found' }, { status: 400 });
  }

  try {
    const notion = new Client({ auth: cred.access_token });
    let cursor;
    const rows = [];

    const filter = mapping.last_synced_at
      ? {
        filter: {
          timestamp: 'last_edited_time',
          last_edited_time: { after: mapping.last_synced_at }
        }
      }
      : {};
    let maxEdited = mapping.last_synced_at;

    do {
      const res = await queryWithBackoff(notion, { database_id, start_cursor: cursor, ...filter });
      rows.push(...res.results);
      cursor = res.has_more ? res.next_cursor : undefined;
      for (const r of res.results) {
        const edited = r.last_edited_time;
        if (!maxEdited || edited > maxEdited) maxEdited = edited;
      }
    } while (cursor);

    const seen = new Set();
    const cards = [];
    let skipped = 0;
    for (const row of rows) {
      const front = extract(row.properties[mapping.front_prop]);
      const back = extract(row.properties[mapping.back_prop]);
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
  } catch (err) {
    console.error('notion fetch error', err);
    const status = err.status || 500;
    if ([401, 403].includes(status)) {
      await updateCredentialStatus(cred.id, { last_error: String(status), disabled: true }, supabase);
    }
    return NextResponse.json({ error: 'Fetch failed' }, { status: 500 });
  }
}
