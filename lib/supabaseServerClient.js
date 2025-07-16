// lib/supabaseServerClient.js
import { createClient } from '@supabase/supabase-js';

/**
 * Create a per-request Supabase client that sends the given JWT.
 * @param {string} token - User's access token.
 */
export function createServerClientWithToken(token) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      auth: { persistSession: false }, // server never persists
    }
  );
}
