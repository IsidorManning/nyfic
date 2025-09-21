'use client'
import { useState } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { CustomButton, LoadingIndicator } from '@/components/ui';
import Link from 'next/link';
import { fetchWithAuth } from '@/lib/utils/apiUtils';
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
    'Track your study time & topics',
    `Create up to ${TOPIC_LIMITS.free} topics`,
    `${FLASHCARD_MONTHLY_LIMITS.free} AI-generated flashcards each month to keep revision steady`,
    `Mentor check-ins: ${MENTOR_LIMITS.free.limit} messages every ${MENTOR_LIMITS.free.days} days grounded in your activity`,
    `Upload limit: ${PLAN_LIMITS.free / MB}MB per file (${PLAN_TOTAL_LIMITS.free / MB}MB total)`,
  ];

  const proFeatures = {
    'AI insights & guidance': [
      `${MENTOR_LIMITS.pro.limit} mentor messages every ${MENTOR_LIMITS.pro.days} day for deeper reflections`,
      'Daily, weekly, and topic-level insights based on your real study patterns',
    ],
    "Unlimited everything": [
      "Unlimited flashcards & sets",
      "Unlimited study topics",
      "Unlimited timer background uploads"
    ],
    "Go further with Pro tools": [
      `Larger uploads: ${PLAN_LIMITS.pro / MB}MB per file (${PLAN_TOTAL_LIMITS.pro / MB}MB total)`,
      'Priority access to community sessions and support',
    ]
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center py-12 px-4">
      <div className="w-full max-w-4xl text-center mb-12 space-y-4">
        <p className="text-sm uppercase tracking-[0.3em] text-pink">Motivation = Data</p>
        <h1 className="text-3xl md:text-4xl font-bold">Choose how you want to use it</h1>
        <p className="text-base text-acc-2">
          Start free to collect and connect your study sessions, topics, flashcards, and quizzes. Upgrade to Nyfic Pro when
          you want AI to read that data and turn it into insights, smarter practice, and personalized motivation.
        </p>
      </div>
      <div className="grid md:grid-cols-2 gap-8 w-full max-w-6xl">
        <div className="border border-theme p-6 rounded-lg flex flex-col bg-black/40">
          <h2 className="text-2xl font-semibold mb-3">Free: Collect &amp; connect</h2>
          <p className="text-sm text-acc-2 mb-6">
            Build your motivation dataset with the tracker at its core. Everything you log feeds the dashboards that keep you
            moving.
          </p>
          <ul className="flex-1 space-y-2 mb-6 list-none">
            {freeFeatures.map((f) => (
              <li key={f} className="flex items-start">
                <IconCheck className="w-5 h-5 text-pink mr-2 mt-0.5" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <p className="font-bold text-pink">$0 / month</p>
        </div>
        <div className="scale-[1.02] relative border-2 border-pink p-6 rounded-lg flex flex-col shadow-lg bg-gradient-to-br from-pink/10 to-black">
          <h3 className="text-2xl font-semibold mb-3 text-pink">Pro — Unlock AI insights</h3>
          <p className="text-sm text-acc-2 mb-6">
            The same tracker, now with AI that reads your history and coaches you forward. Perfect when you want guidance
            that feels like it was written just for you.
          </p>
          <ul className="flex-1 space-y-4 mb-6 list-none">
            {Object.entries(proFeatures).map(([category, features]) => (
              <li key={category}>
                <p className="mb-2 font-semibold">{category}</p>
                <ul className="space-y-2">
                  {features.map((feature) => (
                    <li key={feature} className="flex items-start">
                      <IconCheck className="w-5 h-5 text-pink mr-2 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <p className='text-[14px] mb-4'>First 10 Pro users get Early Supporter Status (personal help, you get to be a part of the development, sneak peeks, priority)</p>
          <p className="font-bold text-pink mb-2">{'$' + PRO_MONTHLY_PRICE.toFixed(2)}/month </p>
          <p className='text-[14px] text-pink font-bold mb-4 italic'>Just {'$' + (PRO_MONTHLY_PRICE / 31).toFixed(2)}/day to have a personal AI study mentor</p>
          <CustomButton
            onClick={handleUpgrade}
            disabled={loading}
            sx={{
              backgroundColor: "pink",
              color: "white"
            }}
          >
            {loading ? <LoadingIndicator /> : 'Unlock AI mentoring'}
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