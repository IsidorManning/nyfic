'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CustomButton } from '@/components/ui';
import YouTubeEmbed from '@/components/landing-page/YouTubeEmbed';
import HowItWorksShowcase from '@/components/landing-page/HowItWorksShowcase';

const SOCIAL_PROOF_ITEMS = [
  {
    emoji: '📆',
    title: 'Consistency changes everything',
    body: 'When you can see your effort, it’s easier to keep going. Momentum stops being a guess and becomes a habit.',
  },
  {
    emoji: '🧭',
    title: 'Your next focus is always clear.',
    body: 'Topics and active goals stay linked so you always know what deserves attention.',
  },
  {
    emoji: '📈',
    title: 'See how every session stacks up.',
    body: 'Notice trends early, celebrate milestones, and trust the path you’re carving.',
  },
];

const WHAT_YOU_CAN_DO = [
  {
    title: 'Celebrate every session',
    body: 'Launch focus sprints with timers, notes, and streak boosts so effort feels tangible.',
    emoji: '✨',
  },
  {
    title: 'Shape your topics',
    body: 'Collect every resource and aha! into living topics that travel with you.',
    emoji: '🗂️',
  },
  {
    title: 'Plan goals that matter',
    body: 'Set intentional milestones and track progress without chasing perfection.',
    emoji: '🎯',
  },
  {
    title: 'See your habits clearly',
    body: 'Let analytics highlight wins, trends, and what deserves attention next.',
    emoji: '📈',
  },
  {
    title: 'Reflect with an AI mentor',
    body: 'Summarize sessions, ask for prompts, and stay curious about what comes next.',
    emoji: '🧠',
  },
];

export default function HomePage() {
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
      const total = scrollHeight - clientHeight;
      const progress = total > 0 ? Math.min(100, (scrollTop / total) * 100) : 0;
      setScrollProgress(progress);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="relative bg-[var(--color-bg-primary)] text-[var(--color-text-primary)]">
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] bg-transparent">
        <div
          className="h-full rounded-r-full bg-pink/80 transition-all duration-200 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      <HowItWorksShowcase />

      <section className="w-full bg-gradient-to-b from-pink/5 via-transparent to-transparent py-20 sm:py-28">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <h2 className="text-3xl font-semibold text-white sm:text-4xl">Consistency changes everything.</h2>
          <p className="mt-6 text-base text-white/70 sm:text-lg">
            When you can see your effort, it&apos;s easier to keep going. Momentum stops being a guess and becomes a habit.
          </p>
          <p className="mt-3 text-base text-white/60 sm:text-lg">
            Nyfic turns discipline into data, and data into insights.
          </p>
        </div>
      </section>

      <section className="w-full py-24 sm:py-28">
        <div className="mx-auto max-w-5xl px-6">
          <div className="mx-auto mb-12 max-w-3xl text-center text-white/70 sm:text-lg">
            Learners across communities use Nyfic to stay accountable and motivated.
          </div>
          <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {SOCIAL_PROOF_ITEMS.map((item) => (
              <li
                key={item.title}
                className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-[0_20px_50px_-25px_rgba(12,12,17,0.8)] transition-transform duration-300 hover:-translate-y-1"
              >
                <span className="absolute right-4 top-4 h-12 w-12 rounded-full bg-gradient-to-br from-pink/30 via-pink/10 to-transparent blur-[3px] opacity-70" />
                <div className="mb-4 inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.35em] text-pink/80">
                  <span className="text-lg">{item.emoji}</span>
                </div>
                <h3 className="text-xl font-semibold text-white">{item.title}</h3>
                <p className="mt-3 text-sm text-white/65 sm:text-base">{item.body}</p>
                <div className="mt-6 h-8 w-full rounded-full bg-gradient-to-r from-pink/25 via-white/5 to-transparent" aria-hidden />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="intro" className="w-full py-24 sm:py-28">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-8 px-6 text-center">
          <div className="max-w-3xl">
            <h2 className="text-3xl font-bold text-white sm:text-4xl">Meet the vision behind Nyfic</h2>
            <p className="mt-4 text-base text-white/70 sm:text-lg">
              In sixty seconds, solo founder Isidor Manning shares how Nyfic helps learners stay on track and build community around deep study.
            </p>
          </div>
          <YouTubeEmbed id="-bOT9qLQND0" />
        </div>
      </section>

      <section className="w-full py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-6 text-center text-white/70">
          <p className="text-lg font-semibold text-white sm:text-xl">A place to grow, and not just to track time</p>
          <p className="mt-4 text-base sm:text-lg">Nyfic is built on a simple idea: learning is how we shape ourselves.</p>
          <p className="mt-3 text-base sm:text-lg text-white">Your sessions become a story.</p>
          <p className="mt-1 text-base sm:text-lg text-white">Your topics become a map.</p>
          <p className="mt-1 text-base sm:text-lg text-white">Your growth becomes something you can see.</p>
          <p className="mt-3 text-base text-white/60 sm:text-lg">
            Minimal, calm, and designed for lifelong curiosity.
          </p>
        </div>
      </section>

      <section className="w-full py-24 sm:py-28">
        <div className="mx-auto max-w-5xl px-6">
          <div className="mb-6 text-center text-white/70 sm:text-lg">
            <h2 className="text-3xl font-bold text-white sm:text-4xl">What you can do</h2>
            <p className="mt-3 max-w-3xl mx-auto text-base text-white/70 sm:text-lg">
              Bring every session, topic, and goal into a calm space where you can follow progress without losing the feeling
              of curiosity.
            </p>
          </div>
          <ul className="grid list-none gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {WHAT_YOU_CAN_DO.map((feature) => (
              <li
                key={feature.title}
                className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-white/80 shadow-[0_20px_50px_-25px_rgba(12,12,17,0.85)] transition-transform duration-300 ease-out hover:-translate-y-1 hover:border-pink/30"
              >
                <span className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-pink/40 blur-[48px] opacity-40 transition-opacity duration-300 group-hover:opacity-80" aria-hidden />
                <div className="mb-4 flex items-center gap-4 text-left">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink/20 text-3xl drop-shadow-[0_6px_18px_rgba(206,171,177,0.25)]">
                    {feature.emoji}
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold text-white sm:text-xl">{feature.title}</h3>
                  </div>
                </div>
                <p className="text-sm text-white/70 sm:text-base">{feature.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="relative w-full py-24 sm:py-28">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-pink/15 via-transparent to-transparent" />
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 text-center">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">Get started free. Go Pro when you’re ready.</h2>
          <p className="max-w-2xl text-base text-white/70 sm:text-lg">
            Capture every deep-work sprint with Nyfic’s timer, topic, and insight tools today. Unlock Nyfic Pro when you
            want to go unlimited, get AI mentoring and deeper analytics.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/signup">
              <CustomButton
                sx={{
                  bgcolor: 'var(--color-pink)',
                  color: 'var(--color-black)',
                  borderColor: 'var(--color-pink)',
                  px: 4,
                  py: 1.75,
                  fontSize: '1.05rem',
                  fontWeight: 600,
                  '&:hover': { opacity: 0.92, bgcolor: 'var(--color-pink)' },
                }}
              >
                Start free
              </CustomButton>
            </Link>
            <Link href="/pricing">
              <CustomButton
                sx={{
                  bgcolor: 'transparent',
                  color: 'var(--color-pink)',
                  borderColor: 'var(--color-pink)',
                  px: 4,
                  py: 1.75,
                  fontSize: '1.05rem',
                  fontWeight: 600,
                  '&:hover': { opacity: 0.9, bgcolor: 'transparent' },
                }}
              >
                Explore Nyfic Pro
              </CustomButton>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
