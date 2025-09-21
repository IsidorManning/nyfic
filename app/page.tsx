'use client';

import Link from 'next/link';
import { CustomButton } from '@/components/ui';

export default function HomePage() {
  return (
    <div className="bg-[var(--color-bg-primary)] text-[var(--color-text-primary)]">
      {/* Hero */}
      <section className="w-full min-h-screen flex justify-center items-center mb-20">
        <div className="mx-auto max-w-5xl px-4 text-center space-y-6">
          <p className="text-sm font-bold text-pink uppercase tracking-[0.25em] text-[var(--color-text-secondary)]">
            Motivation = Data
          </p>
          <h1 className="text-4xl font-bold sm:text-5xl">Collect your study data. Feel your progress.</h1>
          <p className="text-lg text-[var(--color-text-secondary)]">
            Nyfic turns every session, topic, flashcard, and quiz into proof that you&apos;re moving forward. Start free to
            collect and connect your study data; upgrade when you want AI insights that make your motivation smarter.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/signup">
              <CustomButton
                sx={{
                  bgcolor: 'var(--color-pink)',
                  color: 'var(--color-black)',
                  borderColor: 'var(--color-pink)',
                  transition: 'opacity 0.2s ease-in-out',
                  '&:hover': { opacity: 0.9, bgcolor: 'var(--color-pink)' },
                }}
              >
                Start tracking for free
              </CustomButton>
            </Link>
            <Link href="/login">
              <CustomButton
                sx={{
                  bgcolor: 'transparent',
                  color: 'var(--color-pink)',
                  borderColor: 'var(--color-pink)',
                  transition: 'opacity 0.2s ease-in-out',
                  '&:hover': { opacity: 0.9, bgcolor: 'transparent' },
                }}
              >
                Log in
              </CustomButton>
            </Link>
          </div>
        </div>
      </section>

      {/* Collect, Connect, Use */}
      <section className="w-full py-24">
        <div className="mx-auto max-w-5xl px-4 text-center space-y-6">
          <h2 className="text-3xl font-bold">Collect it. Connect it. Use it.</h2>
          <p className="text-[var(--color-text-secondary)]">
            Motivation grows when your effort is visible. Nyfic keeps every piece of study data in one place so you can
            see momentum building in real time.
          </p>
          <div className="grid gap-8 text-left sm:grid-cols-3">
            <div className="space-y-2">
              <h3 className="text-xl font-semibold">Collect</h3>
              <p className="text-[var(--color-text-secondary)]">
                Track focused sessions, log topics, and capture what you&apos;re learning without juggling multiple apps.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-semibold">Connect</h3>
              <p className="text-[var(--color-text-secondary)]">
                Link flashcards, quizzes, goals, and notes back to the topics they belong to so the story of your effort
                stays connected.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-semibold">Use</h3>
              <p className="text-[var(--color-text-secondary)]">
                Turn your data into streaks, charts, reflections, and encouragement that keep you showing up.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Plan narrative */}
      <section className="w-full py-24">
        <div className="mx-auto max-w-5xl px-4 space-y-6 text-center">
          <h2 className="text-3xl font-bold">Two tiers, one philosophy</h2>
          <p className="text-[var(--color-text-secondary)]">
            Start with the free tracker to build your motivation dataset. When you&apos;re ready, Nyfic Pro layers AI insights
            on top of the data you already trust.
          </p>
          <div className="grid gap-8 text-left sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--color-border)] p-6 space-y-4 bg-black/30">
              <h3 className="text-2xl font-semibold">Free — Collect &amp; connect</h3>
              <p className="text-[var(--color-text-secondary)]">
                Perfect for building your study habit. Keep your sessions, topics, flashcards, and quizzes together so
                progress is easy to see and celebrate.
              </p>
              <ul className="list-disc list-inside space-y-2 text-[var(--color-text-secondary)]">
                <li>Unlimited study sessions with streak tracking</li>
                <li>Organize topics, goals, and schedules in one timeline</li>
                <li>Auto-generate flashcards and quizzes each month</li>
                <li>Core analytics that translate data into motivation</li>
              </ul>
            </div>
            <div className="rounded-xl border border-pink p-6 space-y-4 bg-pink/10">
              <h3 className="text-2xl font-semibold text-pink">Pro — Use AI to stay motivated</h3>
              <p className="text-[var(--color-text-secondary)]">
                The same tracker, now supercharged. Nyfic Pro reads your study data and delivers insights, guidance, and
                smarter flashcards tailored to your progress.
              </p>
              <ul className="list-disc list-inside space-y-2 text-[var(--color-text-secondary)]">
                <li>AI mentor reflections grounded in your actual study history</li>
                <li>Smarter flashcards, quizzes, and reminders generated from your notes</li>
                <li>Deeper analytics that highlight patterns and wins automatically</li>
                <li>Priority support and community events for ambitious learners</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="w-full py-24">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="mb-12 text-center text-3xl font-bold">Everything feeds your motivation dataset</h2>
          <ul className="grid gap-8 sm:grid-cols-2 md:grid-cols-3">
            <li>
              <h3 className="mb-2 font-semibold">Sessions</h3>
              <p className="text-[var(--color-text-secondary)]">Build streaks, tag focus modes, and watch minutes turn into momentum.</p>
            </li>
            <li>
              <h3 className="mb-2 font-semibold">Topics</h3>
              <p className="text-[var(--color-text-secondary)]">Map everything you&apos;re studying so progress stays organized and searchable.</p>
            </li>
            <li>
              <h3 className="mb-2 font-semibold">Goals</h3>
              <p className="text-[var(--color-text-secondary)]">Plan weekly targets and measure how your effort compounds over time.</p>
            </li>
            <li>
              <h3 className="mb-2 font-semibold">Flashcards</h3>
              <p className="text-[var(--color-text-secondary)]">Generate cards from notes and track reviews to surface what needs work.</p>
            </li>
            <li>
              <h3 className="mb-2 font-semibold">Analytics</h3>
              <p className="text-[var(--color-text-secondary)]">Visualize study time, streaks, and trends—clear proof that you&apos;re improving.</p>
            </li>
            <li>
              <h3 className="mb-2 font-semibold">Quizzes &amp; Mentor</h3>
              <p className="text-[var(--color-text-secondary)]">Practice with auto-built quizzes and reflect with an AI mentor that knows your data.</p>
            </li>
          </ul>
        </div>
      </section>

      {/* AI Mentor Spotlight */}
      <section className="w-full py-24">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <h2 className="mb-4 text-3xl font-bold">An AI mentor that learns with you, not for you.</h2>
          <p className="mx-auto max-w-3xl text-[var(--color-text-secondary)]">
            The mentor isn&apos;t a random chatbot—it&apos;s powered by the sessions, topics, flashcards, and reflections you
            already track. Upgrade to Nyfic Pro when you want guidance grounded in your own data, not generic advice.
          </p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="w-full py-24">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <p className="text-sm font-bold text-pink uppercase tracking-[0.25em] text-[var(--color-text-secondary)]">Get started</p>
          <p className="mb-8 text-2xl">Collect your study data today; upgrade when you&apos;re ready for AI insights.</p>
          <Link href="/signup">
            <CustomButton
              sx={{
                bgcolor: 'var(--color-pink)',
                color: 'var(--color-black)',
                borderColor: 'var(--color-pink)',
                px: 4,
                py: 2,
                fontSize: '1.125rem',
                transition: 'opacity 0.2s ease-in-out',
                '&:hover': { opacity: 0.9, bgcolor: 'var(--color-pink)' },
              }}
            >
              Start for free
            </CustomButton>
          </Link>
        </div>
      </section>
    </div>
  );
}
