'use client';

import Link from 'next/link';
import { CustomButton } from '@/components/ui';

export default function HomePage() {
  return (
    <div className="bg-[var(--color-bg-primary)] text-[var(--color-text-primary)]">
      {/* Hero */}
      <section className="w-full h-screen flex justify-center items-center mb-20">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <h1 className="mb-6 text-4xl font-bold sm:text-5xl">Study that compounds.</h1>
          <p className="mb-8 text-lg text-[var(--color-text-secondary)]">
            Nyfic helps you track sessions, set goals, make flashcards, and reflect with an AI mentor—so learning turns into momentum.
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

      {/* Problem to Solution */}
      <section className="w-full py-24">
        <div className="mx-auto max-w-5xl space-y-6 px-4 text-center">
          <h2 className="text-3xl font-bold">Nyfic unifies your learning.</h2>
          <p className="text-[var(--color-text-secondary)]">
            Tired of juggling timers, notes, flashcards, and goals across different apps? Tired of most AI mentors not actually helping you?
          </p>
          <p className="text-[var(--color-text-secondary)]">
            All your study activity feeds into one AI mentor in Nyfic that actually knows your progress. You deserve a system that learns with you, not for you.
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="w-full py-24">
        <div className="mx-auto max-w-5xl px-4">
          <h2 className="mb-12 text-center text-3xl font-bold">Features</h2>
          <ul className="grid gap-8 sm:grid-cols-2 md:grid-cols-3">
            <li>
              <h3 className="mb-2 font-semibold">Sessions</h3>
              <p className="text-[var(--color-text-secondary)]">Start focused sessions and build streaks.</p>
            </li>
            <li>
              <h3 className="mb-2 font-semibold">Topics</h3>
              <p className="text-[var(--color-text-secondary)]">Organize what you’re learning.</p>
            </li>
            <li>
              <h3 className="mb-2 font-semibold">Goals</h3>
              <p className="text-[var(--color-text-secondary)]">Turn intentions into weekly momentum.</p>
            </li>
            <li>
              <h3 className="mb-2 font-semibold">Flashcards</h3>
              <p className="text-[var(--color-text-secondary)]">Auto-generate cards from your notes.</p>
            </li>
            <li>
              <h3 className="mb-2 font-semibold">Analytics</h3>
              <p className="text-[var(--color-text-secondary)]">Know what works. Improve faster.</p>
            </li>
            <li>
              <h3 className="mb-2 font-semibold">AI Mentoring</h3>
              <p className="text-[var(--color-text-secondary)]">Reflect with someone who knows your study journey</p>
            </li>
          </ul>
        </div>
      </section>

      {/* AI Mentor Spotlight */}
      <section className="w-full py-24">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <h2 className="mb-4 text-3xl font-bold">Your AI Mentor</h2>
          <p className="mx-auto max-w-3xl text-[var(--color-text-secondary)]">
            Most “AI mentors” are just answer bots. Nyfic’s mentor connects to your sessions, topics, goals, flashcards, and analytics to give you personalized guidance grounded in your own learning data—a companion that learns with you.
          </p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="w-full py-24">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <p className="mb-8 text-2xl">Join free — no credit card</p>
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
              Join free
            </CustomButton>
          </Link>
        </div>
      </section>
    </div>
  );
}
