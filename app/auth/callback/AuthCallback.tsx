'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export default function AuthCallback() {
  const router = useRouter();

  useEffect(() => {
    const run = async () => {
      const { data: { session }, error } = await supabase.auth.getSession();

      if (error) {
        console.error('Auth callback error:', error);
        router.replace('/auth/error');
        return;
      }

      if (session) {
        router.replace('/dashboard');
      } else {
        router.replace('/login');
      }
    };
    run();
  }, [router]);

  return <p>Signing you in…</p>;
}
