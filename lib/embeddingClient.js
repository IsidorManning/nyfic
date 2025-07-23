// This file lives under /lib/client so Next.js will never bundle server code here

/**
 * Tell the server to update or delete an embedding.
 * @param {'upsert'|'delete'} action
 * @param {string} table
 * @param {Object} record
 * @param {string} token  // Supabase access token
 */
export async function requestEmbeddingUpdate(action, table, record, token) {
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
