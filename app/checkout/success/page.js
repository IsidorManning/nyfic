"use client";

import Link from 'next/link';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';

function SuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const { session } = useAuth();
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const confirm = async () => {
      if (!sessionId || !session?.access_token) return;
      setUpdating(true);
      try {
        await fetch('/api/confirm-subscription', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ sessionId }),
        });
      } catch (err) {
        console.error('Confirm subscription error:', err);
      } finally {
        setUpdating(false);
      }
    };
    confirm();
  }, [sessionId, session]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center pb-40 text-white">
      <h1 className="text-3xl font-bold text-pink mb-4">Thank you for your support!</h1>
      <p className="mb-6 text-center">Your payment was successful. You now have access to Nyfic Pro features. You can cancel at any time in the settings page.</p>
      {updating && <p className="mb-4">Activating your subscription...</p>}
      <Link href="/dashboard" className="text-pink underline">
        Go to Dashboard
      </Link>
    </div>
  );
}

export default function CheckoutSuccess() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-white">Loading...</div>}>
      <SuccessContent />
    </Suspense>
  );
}