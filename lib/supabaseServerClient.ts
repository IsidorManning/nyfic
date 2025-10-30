// lib/supabaseServerClient.ts
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

/**
 * Create a per-request Supabase client that sends the given JWT.
 */
export function createServerClientWithToken(token: string): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL as string,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string,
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

/**
 * Authenticate a Next.js API request using the Authorization bearer token.
 * Returns the Supabase client and user if valid, otherwise an error string.
 */
export async function authenticateRequest(
  req: Request
): Promise<{ supabase?: SupabaseClient; user?: User; error?: string }> {
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/, '');
  if (!token) {
    return { error: 'Unauthorized' };
  }

  const supabase = createServerClientWithToken(token);
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { error: 'Unauthorized' };
  }

  return { supabase, user };
}

