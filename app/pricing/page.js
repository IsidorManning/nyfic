'use client'
import { useState } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { CustomButton, LoadingIndicator } from '@/components/ui';
import Link from 'next/link';
import {
  PLAN_LIMITS,
  PLAN_TOTAL_LIMITS,
  TOPIC_LIMITS,
  FLASHCARD_MONTHLY_LIMITS,
  MENTOR_LIMITS,
  PRO_MONTHLY_PRICE,
} from '@/lib/utils/constants';

export default function PricingPage() {
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const { fetchWithAuth } = await import('@/lib/utils/apiUtils');
      const res = await fetchWithAuth('/api/create-checkout-session', {
        method: 'POST'
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      console.error('Checkout session error:', err);
    } finally {
      setLoading(false);
    }
  };

  const MB = 1024 * 1024;
  const freeFeatures = [
    'Core study tracking features',
    `Up to ${TOPIC_LIMITS.free} topics`,
    `${FLASHCARD_MONTHLY_LIMITS.free} AI-generated flashcards per month`,
    `Chat with the mentor up to ${MENTOR_LIMITS.free.limit} messages every ${MENTOR_LIMITS.free.days} days`,
    `Upload limit: ${PLAN_LIMITS.free / MB}MB per file (${PLAN_TOTAL_LIMITS.free / MB}MB total)`,
  ];

  const proFeatures = [
    'Everything in Free',
    'Unlimited topics',
    'Unlimited flashcards & Sets',
    `Chat with the mentor up to ${MENTOR_LIMITS.pro.limit} messages every ${MENTOR_LIMITS.pro.days} day`,
    `Larger uploads: ${PLAN_LIMITS.pro / MB}MB per file (${PLAN_TOTAL_LIMITS.pro / MB}MB total)`,
    'Advanced analytics',
    'Unlimited Timer Background Uploads',
    'Nyfic Discord & Early Supporter Status',
  ];

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center py-12 px-4">
      <h1 className="text-4xl font-bold mb-8">Upgrade Your Plan!</h1>
      <div className="grid md:grid-cols-2 gap-8 w-full max-w-4xl">
        <div className="border border-theme p-6 rounded-lg flex flex-col">
          <h2 className="text-2xl font-semibold mb-4">Free</h2>
          <ul className="flex-1 space-y-2 mb-6 list-none">
            {freeFeatures.map((f) => (
              <li key={f} className="flex items-center">
                <IconCheck className="w-5 h-5 text-pink mr-2" />
                {f}
              </li>
            ))}
          </ul>
          <p className="font-bold text-pink">$0 / month</p>
        </div>
        <div className="scale-[1.02] relative border-2 border-pink p-6 rounded-lg flex flex-col shadow-lg bg-gradient-to-br from-pink/10 to-black">
          <h2 className="text-2xl font-semibold mb-4 text-pink">Nyfic Pro</h2>
          <ul className="flex-1 space-y-2 mb-6 list-none">
            {proFeatures.map((f) => (
              <li key={f} className="flex items-center">
                <IconCheck className="w-5 h-5 text-pink mr-2" />
                {f}
              </li>
            ))}
          </ul>
          <p className="font-bold text-pink mb-4">{'$' + PRO_MONTHLY_PRICE.toFixed(2)} / month</p>
          <CustomButton
            onClick={handleUpgrade}
            disabled={loading}
            className="bg-pink text-pink font-semibold py-2 rounded hover:opacity-90 disabled:opacity-70"
          >
            {loading ? <LoadingIndicator /> : 'Buy Pro'}
          </CustomButton>
        </div>
      </div>
      <p className="mt-8 text-center max-w-2xl text-sm text-acc-2">
        You can cancel your subscription at any time from the{' '}
        <Link href="/settings" className="text-pink hover:underline">
          settings page
        </Link>
        . Cancellation takes effect immediately and your plan will revert to Free. Payments powered by{' '}
        <Link href="https://stripe.com" className="text-pink hover:underline">
          Stripe
        </Link>.
      </p>

    </div>
  );
}