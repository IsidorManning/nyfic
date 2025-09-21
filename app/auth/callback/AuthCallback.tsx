'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export default function AuthCallback() {
  const router = useRouter();

  useEffect(() => {
    const run = async () => {
      // IMPORTANT: pass the full URL, not just the code string
      const { data, error } = await supabase.auth.exchangeCodeForSession(window.location.href);

      if (error) {
        console.error('Auth callback exchange error:', error);
        router.replace('/auth/error');
        return;
      }

      // success
      router.replace('/dashboard');
    };
    run();
  }, [router]);

  return <p>Signing you in…</p>;
}
