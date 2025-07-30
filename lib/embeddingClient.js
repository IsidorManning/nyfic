// This file lives under /lib so it can be imported on the client without
// accidentally bundling any server-only secrets. It exposes a helper for
// requesting embedding updates from the API route.

/**
 * Tell the server to create/update or delete an embedding for a specific record
 * belonging to the current user. The request is authenticated using the
 * provided Supabase session token.
 *
 * @param {string} table - Table name of the record (e.g. 'materials')
 * @param {Object} record - Record data including at least an `id`
 * @param {'upsert'|'delete'} [action='upsert'] - Operation to perform
 * @param {string} token - Supabase access token for the current user
 */
export async function requestEmbeddingUpdate(table, record, action = 'upsert', token) {
  if (!token) throw new Error('Missing auth token for embedding update');
  const res = await fetch('/api/update-embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ action, table, record }),
  });
  if (!res.ok) {
    const err = await res.json();
    console.error('Embedding update failed:', err);
  }
}
