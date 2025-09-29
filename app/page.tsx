'use client';

import Link from 'next/link';
import { CustomButton } from '@/components/ui';

export default function HomePage() {
  return (
    <div className="bg-[var(--color-bg-primary)] text-[var(--color-text-primary)]">
      {/* Hero */}
      <section className="w-full min-h-screen flex justify-center items-center mb-20">
        <div className="mx-auto max-w-5xl px-4 text-center space-y-6">
          <h1 className="text-4xl font-bold sm:text-5xl">Stay consistent. Track your study growth.</h1>
          <p className="text-lg text-[var(--color-text-secondary)]">
            Built by and for students, Nyfic is the connected study tracker (sessions, topics, goals) that helps you stay consistent and see progress.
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
                Start free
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
          <h2 className="text-3xl font-bold">Build momentum with clear progress</h2>
          <p className="text-[var(--color-text-secondary)]">
            When your effort is visible, motivation grows. Nyfic keeps your study life in one place so showing up gets
            easier.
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
          <h2 className="text-3xl font-bold">Free to start. Pro when you want unlimited.</h2>
          <p className="text-[var(--color-text-secondary)]">Start simple to build the habit. Upgrade to go unlimited and sustain it.</p>
          <div className="grid gap-8 text-left sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--color-border)] p-6 space-y-4 bg-black/30">
              <h3 className="text-2xl font-semibold">Free—Collect &amp; connect</h3>
              <p className="text-[var(--color-text-secondary)]">
                Perfect for building your study habit. Keep your sessions, topics, flashcards, and quizzes together so
                progress is easy to see and celebrate.
              </p>
              <ul className="list-disc list-inside space-y-2 text-[var(--color-text-secondary)]">
                <li>Track up to 3 sessions/day</li>
                <li>Create up to 3 topics</li>
                <li>View basic stats</li>
              </ul>
            </div>
            <div className="rounded-xl border border-pink p-6 space-y-4 bg-pink/10">
              <h3 className="text-2xl font-semibold text-pink">Pro—Sustain</h3>
              <p className="text-[var(--color-text-secondary)]">Go unlimited and get tools that help you keep going.</p>
              <ul className="list-disc list-inside space-y-2 text-[var(--color-text-secondary)]">
                <li>Unlimited sessions &amp; topics</li>
                <li>Detailed history, session editor, streak freeze, weekly reports</li>
                <li className="text-[var(--color-text-secondary)]/80">Streak freeze lets you skip weekends + 1 weekday/week</li>
                <li>Exclusive access to AI mentoring + more flashcards capabilities</li>
                <li>Includes Founding Member badge</li>
              </ul>
              <p className="pt-2 font-semibold text-pink">$3.99/month<span className="text-[var(--color-text-secondary)]"> — first 20 users get Founder Early Status</span></p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="w-full py-24">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="mb-12 text-center text-3xl font-bold">Designed for consistent study</h2>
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
          <h2 className="mb-4 text-3xl font-bold">Stay consistent, feel supported</h2>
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
          <p className="mb-8 text-2xl">Start free. Upgrade anytime to go unlimited and stay consistent.</p>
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
              Start free
            </CustomButton>
          </Link>
        </div>
      </section>
    </div>
  );
}
