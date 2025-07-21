import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/AuthContext';

export const metadata = {
  title: 'Checkout Success',
};

export default function CheckoutSuccess() {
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
    <div className="min-h-screen flex flex-col items-center mb-20 text-white">
      <h1 className="text-3xl font-bold text-pink mb-4">Thank you for upgrading!</h1>
      <p className="mb-6 text-center">Your payment was successful. You now have access to Nyfic Pro features.</p>
      {updating && <p className="mb-4">Activating your subscription...</p>}
      <Link href="/dashboard" className="text-pink underline">
        Go to Dashboard
      </Link>
    </div>
  );
}