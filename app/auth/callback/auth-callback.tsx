'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export function AuthCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams.toString();

  useEffect(() => {
    const handleAuth = async () => {
      const params = new URLSearchParams(searchParamsString);
      const code = params.get('code');
      const error = params.get('error');
      const errorDescription = params.get('error_description');

      if (error || errorDescription) {
        console.error('Auth callback error:', errorDescription ?? error ?? 'Unknown error');
        router.replace('/auth/error');
        return;
      }

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        console.error('Auth callback session error:', sessionError);
      }

      if (session) {
        router.replace('/dashboard');
        return;
      }

      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          console.error('Auth callback exchange error:', exchangeError);
          router.replace('/auth/error');
          return;
        }

        router.replace('/dashboard');
        return;
      }

      router.replace('/login');
    };

    void handleAuth();
  }, [router, searchParamsString]);

  return <p>Signing you in…</p>;
}
