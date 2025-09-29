'use client'
import { useState } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { CustomButton, LoadingIndicator } from '@/components/ui';
import { fetchWithAuth } from '@/lib/utils/apiUtils';
import Link from 'next/link';
import {
  TOPIC_LIMITS,
  PRO_MONTHLY_PRICE,
  SESSION_DAILY_LIMITS,
} from '@/lib/utils/constants';

export default function PricingPage() {
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const res = await fetchWithAuth('/api/create-checkout-session', { method: 'POST' });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
    } catch (err) {
      console.error('Checkout session error:', err);
    } finally {
      setLoading(false);
    }
  };

  const freeFeatures = [
    `Track up to ${SESSION_DAILY_LIMITS.free} sessions/day`,
    `Create up to ${TOPIC_LIMITS.free} topics`,
    'View basic stats',
  ];

  const proFeatures = [
    'Unlimited sessions & topics',
    'Detailed history',
    'Streak freeze (skip weekends + 1 weekday)',
    'Weekly reports',
    'Exclusive access to AI mentoring + more flashcards capabilities',
    'Includes Founding Member badge',
  ];

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center py-12 px-4">
      <div className="w-full max-w-4xl text-center mb-12 space-y-4">
        <h1 className="text-3xl md:text-4xl font-bold">
          Choose your plan. Start free, upgrade when you’re ready to stay consistent.
        </h1>
        <p className="text-base text-acc-2">
          Nyfic helps you track your studies, build streaks, and stay motivated. Start with Free to build the habit.
          Upgrade to Pro for unlimited tracking, streak freeze, and exclusive features.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 w-full max-w-6xl">
        {/* Free plan */}
        <div className="border border-theme p-6 rounded-lg flex flex-col bg-black/40">
          <h2 className="text-2xl font-semibold mb-2">Free — Build the habit</h2>
          <p className="text-sm text-acc-2 mb-6">Perfect to get started with study tracking.</p>
          <ul className="flex-1 space-y-2 mb-6 list-none">
            {freeFeatures.map((f) => (
              <li key={f} className="flex items-start">
                <IconCheck className="w-5 h-5 text-pink mr-2 mt-0.5" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between">
            <p className="font-bold text-white/90">$0 / month</p>
            <CustomButton href="/signup" className="!border-pink text-pink">
              Start free
            </CustomButton>
          </div>
        </div>

        {/* Pro plan */}
        <div className="relative scale-[1.02] border-2 border-pink p-6 rounded-lg flex flex-col shadow-lg bg-gradient-to-br from-pink/10 to-black">
          <div className="absolute -top-3 left-4 bg-pink text-white text-xs font-bold px-3 py-1 rounded-full border border-black/20">
            Pro—Best for consistency
          </div>
          <h3 className="text-2xl font-semibold mb-2 text-pink">Pro—Stay consistent & unlock motivation</h3>
          <p className="text-sm text-acc-2 mb-6">For learners who want unlimited tracking, deeper insights, and exclusive tools.</p>
          <ul className="flex-1 space-y-2 mb-6 list-none">
            {proFeatures.map((f) => (
              <li key={f} className="flex items-start">
                <IconCheck className="w-5 h-5 text-pink mr-2 mt-0.5" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between mb-2">
            <p className="font-bold text-pink">{'$' + PRO_MONTHLY_PRICE.toFixed(2)}/month</p>
            <CustomButton
              onClick={handleUpgrade}
              disabled={loading}
              sx={{ backgroundColor: 'pink', color: 'white' }}
            >
              {loading ? <LoadingIndicator /> : 'Upgrade to Pro'}
            </CustomButton>
          </div>
          <p className="text-sm text-white/80 mb-1">First 20 users get Founder Early Status.</p>
          <p className="text-xs text-white/70">Cancel anytime.</p>
        </div>
      </div>

      <p className="mt-8 text-center max-w-2xl text-sm text-acc-2">
        You can cancel your subscription at any time from the{' '}
        <Link href="/settings" className="text-pink hover:underline">settings page</Link>.
        Payments powered by <Link href="https://stripe.com" className="text-pink hover:underline">Stripe</Link>.
      </p>
    </div>
  );
}
