'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, type Variants } from 'framer-motion';
import { IconClock, IconBook, IconLayoutDashboard } from '@tabler/icons-react';
import Timer from '@/components/sessions/Timer';
import TopicTimeDistribution from '@/components/dashboard/TopicTimeDistribution';
import TopicOverview from '@/components/topics/TopicOverview';
import MomentumDisplay from '@/components/dashboard/MomentumDisplay';
import TopMetrics from '@/components/dashboard/TopMetrics';
import StudyCalendar from '@/components/dashboard/StudyCalendar';
import HabitsCard from '@/components/dashboard/HabitsCard';
import HowItWorksDemoProviders from '@/components/landing-page/HowItWorksDemoProviders';
import { CustomButton } from '@/components/ui';
import {
  type MetricSlotConfig,
  type DashboardMetricSlotId,
} from '@/components/customization/dashboard/dashboardConfig';
import { type DashboardMetricKey, type DashboardMetricValues } from '@/components/dashboard/metrics/catalog';

const MemoTimer = React.memo(Timer);
const MemoTopicTimeDistribution = React.memo(TopicTimeDistribution);
const MemoTopicOverview = React.memo(TopicOverview);
const MemoMomentumDisplay = React.memo(MomentumDisplay);
const MemoTopMetrics = React.memo(TopMetrics);
const MemoStudyCalendar = React.memo(StudyCalendar);
const MemoHabitsCard = React.memo(HabitsCard);

const formatDuration = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const deterministicRandom = (index: number, seed: number) => {
  const x = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

type StageConfig = {
  title: string;
  subtitle: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  primaryLabel: string;
  secondaryLabel: string;
  content: React.ReactNode;
};

const heroCopy = {
  headline: 'Your learning, made measurable.',
  description: 'Nyfic helps you see your growth; one session, one streak, one insight at a time. Designed for learners who treat focus as a craft.',
  guidance:
    'Scroll to see the real tools you will use to capture time, understand progress, and turn study sessions into confident outcomes.',
};

const panelTransition = { duration: 0.55, ease: [0.33, 1, 0.68, 1] };

const panelVariants: Variants = {
  active: {
    opacity: 1,
    y: 0,
    scale: 0.98,
    pointerEvents: 'auto' as const,
    transition: panelTransition,
  },
  inactive: (direction: number) => ({
    opacity: 0,
    y: direction < 0 ? -8 : 8,
    scale: 1,
    pointerEvents: 'none' as const,
    transition: panelTransition,
  }),
};

const headerPrimaryVariants = {
  initial: { y: 30, opacity: 0 },
  animate: {
    y: 0,
    opacity: 1,
    transition: { duration: 0.35, ease: [0.34, 1.56, 0.64, 1] },
  },
};

const headerSecondaryVariants = {
  initial: { y: 60, opacity: 0, scale: 0.85 },
  animate: {
    y: 0,
    opacity: 1,
    scale: 1,
    transition: { duration: 0.45, ease: [0.34, 1.56, 0.64, 1] },
  },
};

const headerIconVariants = {
  initial: { rotate: -10, scale: 0.85, opacity: 0 },
  animate: {
    rotate: 0,
    scale: 1,
    opacity: 1,
    transition: { duration: 0.4, ease: [0.34, 1.56, 0.64, 1] },
  },
};

const MotionPanel = motion.div;

const HowItWorksShowcase: React.FC = () => {
  const stageRefs = useRef<Array<HTMLElement | null>>([]);

  const [calendarDate, setCalendarDate] = useState(() => new Date(Date.UTC(2025, 9, 15)));
  const [activeStage, setActiveStage] = useState(0);
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(min-width: 1024px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const query = window.matchMedia('(min-width: 1024px)');
    const update = (event?: MediaQueryListEvent) => setIsDesktop(event ? event.matches : query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const demoTopics = useMemo(
    () => [
      {
        id: 'topic-linear-algebra',
        topic_id: 'topic-linear-algebra',
        name: 'Linear Algebra',
        total_study_time: 5_400,
        status: 'in_progress',
        theoretical: 0.82,
        practical: 0.64,
        problem_solving: 0.77,
        recent_practice: 0.68,
      },
      {
        id: 'topic-neural-networks',
        topic_id: 'topic-neural-networks',
        name: 'Neural Networks',
        total_study_time: 3_600,
        status: 'in_progress',
        theoretical: 0.74,
        practical: 0.58,
        problem_solving: 0.71,
        recent_practice: 0.59,
      },
      {
        id: 'topic-chemistry',
        topic_id: 'topic-chemistry',
        name: 'Organic Chemistry',
        total_study_time: 4_200,
        status: 'reviewing',
        theoretical: 0.69,
        practical: 0.51,
        problem_solving: 0.63,
        recent_practice: 0.47,
      },
      {
        id: 'topic-history',
        topic_id: 'topic-history',
        name: 'World History',
        total_study_time: 2_700,
        status: 'not_started',
        theoretical: 0.55,
        practical: 0.33,
        problem_solving: 0.41,
        recent_practice: 0.29,
      },
    ],
    [],
  );

  const demoTopicSeries = useMemo(() => {
    const pseudoRandom = (value: number) => {
      const x = Math.sin(value) * 10000;
      return x - Math.floor(x);
    };
    const anchor = new Date(Date.UTC(2025, 9, 15));

    const createDailySeries = (days: number, seed: number, min = 0.4, amplitude = 1.6) => {
      const results: { date: string; hours: number }[] = [];
      for (let i = 0; i < days; i++) {
        const date = new Date(anchor);
        date.setUTCDate(anchor.getUTCDate() - (days - 1 - i));
        const base = pseudoRandom(seed + i * 0.47);
        const hours = Number((min + base * amplitude).toFixed(2));
        results.push({ date: date.toISOString().split('T')[0] ?? '', hours });
      }
      return results;
    };

    const createMonthlySeries = (months: number, seed: number) => {
      const results: { date: string; hours: number }[] = [];
      for (let i = 0; i < months; i++) {
        const monthDate = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 1));
        monthDate.setUTCMonth(anchor.getUTCMonth() - (months - 1 - i));
        const base = pseudoRandom(seed + i * 0.63);
        const hours = Number((3 + base * 12).toFixed(2));
        results.push({
          date: `${monthDate.getUTCFullYear()}-${String(monthDate.getUTCMonth() + 1).padStart(2, '0')}`,
          hours,
        });
      }
      return results;
    };

    return demoTopics.reduce((acc, topic, index) => {
      const topicId = topic.topic_id ?? `demo-topic-${index}`;
      const seed = (index + 1) * 2.31;
      acc[topicId] = {
        week: createDailySeries(7, seed, 0.5 + index * 0.1, 1.2 + index * 0.2),
        month: createDailySeries(30, seed + 5.7, 0.4 + index * 0.08, 1.6 + index * 0.25),
        year: createMonthlySeries(12, seed + 11.3),
      };
      return acc;
    }, {} as Record<string, Record<string, { date: string; hours: number }[]>>);
  }, [demoTopics]);

  const demoTopicDefaultSeries = useMemo(() => {
    const firstTopic = demoTopics[0];
    if (!firstTopic) return [];
    const topicId = firstTopic.topic_id ?? 'demo-topic-0';
    return demoTopicSeries[topicId]?.week ?? [];
  }, [demoTopicSeries, demoTopics]);

  const demoProductivityStats = useMemo(
    () => {
      const weekdayHours = [2.8, 3.4, 4.1, 4.6, 4.2, 1.9, 1.2];
      const hourlyPattern = [
        0.1, 0.05, 0, 0, 0.05, 0.25, 0.5, 0.8,
        1.1, 1.5, 1.7, 1.4, 1.1, 0.9, 0.8, 0.6,
        0.5, 0.7, 0.95, 1.2, 0.9, 0.5, 0.3, 0.15,
      ];
      return {
        weekdayTotals: weekdayHours.map((hours) => Math.round(hours * 3600)),
        hourlyTotals: hourlyPattern.map((hours) => Math.round(hours * 3600)),
        avgSessionHours: 1.35,
      };
    },
    [],
  );

  const trackTimePanel = useMemo(
    () => (
      <MemoTimer
        initialDuration={25 * 60}
        initialTopic={demoTopics[0]}
        sessionNotes="Structured matrices unlocked today. Remember to revisit vector spaces tomorrow."
        onNotesSave={async () => { }}
        sessionTodos={[
          { id: 'todo-1', text: 'Complete eigenvalues drill', completed: false },
          { id: 'todo-2', text: 'Summarise lecture highlights', completed: true },
        ]}
        onTodosChange={async () => { }}
        enableCustomization={false}
      />
    ),
    [demoTopics],
  );

  const topicDepthPanel = useMemo(
    () => (
      <div className="flex h-full flex-col gap-6">
        <div className="rounded-3xl border border-white/10 bg-black/60 p-6">
          <MemoTopicTimeDistribution
            demoTopics={demoTopics}
            demoData={demoTopicDefaultSeries}
            demoSeriesByTopicAndRange={demoTopicSeries}
            defaultRange="week"
          />
        </div>
        <div className="rounded-3xl border border-white/10 bg-black/60 p-6">
          <MemoTopicOverview topics={demoTopics} />
        </div>
      </div>
    ),
    [demoTopicDefaultSeries, demoTopicSeries, demoTopics],
  );

  const calendarData = useMemo(() => {
    const anchorDate = new Date(Date.UTC(2025, 9, 15));
    return Array.from({ length: 60 }).map((_, index) => {
      const date = new Date(anchorDate);
      date.setUTCDate(anchorDate.getUTCDate() - index);
      return {
        date: date.toISOString().split('T')[0] ?? '',
        total_seconds: Math.round(900 + deterministicRandom(index + 5, 4.73) * 7_800),
      };
    });
  }, []);

  const demoMetrics = useMemo(
    () => [
      {
        title: 'Level',
        value: 7,
        progress: 0.45,
        icon: IconClock,
        tooltip: 'Levels grow with every 10 hours logged. You are halfway to Level 8.',
      },
      {
        title: 'Top Topic This Week',
        value: 'Neural Networks',
        progress: 0.6,
        icon: IconBook,
        tooltip: 'Neural Networks took most of your time this week. Keep the streak alive.',
      },
      {
        title: 'Avg Daily Study Time',
        value: '2.4h',
        progress: 0.4,
        icon: IconClock,
        tooltip: 'Your average daily commitment for the last month.',
      },
      {
        title: 'Focus Quality',
        value: '78%',
        progress: 0.78,
        icon: IconLayoutDashboard,
        tooltip: 'Active study time versus total timer duration. Lower breaks, higher focus.',
      },
    ],
    [],
  );

  const totalStudyDisplayFeatures = useMemo(
    () => ({ currentSessionLink: false }),
    [],
  );
  const summarySlots = useMemo<MetricSlotConfig[]>(() => [], []);
  const metricValues = useMemo<DashboardMetricValues>(() => ({}), []);
  const metricLoading = useMemo<Partial<Record<DashboardMetricKey, boolean>>>(() => ({}), []);
  const handleSummarySlotSelect = useCallback(
    (_slotId: DashboardMetricSlotId) => {},
    [],
  );
  const handleSummarySlotReorder = useCallback(
    (_activeId: DashboardMetricSlotId, _overId: DashboardMetricSlotId) => {},
    [],
  );
  const selectedSummarySlotId: DashboardMetricSlotId | null = null;
  const isSummaryEditing = false;

  const dashboardInsightsPanel = useMemo(
    () => (
      <div className="flex h-full flex-col gap-6">
        <div className="rounded-3xl border border-white/10 bg-black/60 p-6">
          <MemoMomentumDisplay
            totalSeconds={96_000}
            currentSessionTime={1_200}
            isRunning
            formatTime={formatDuration}
            isBreak={false}
            featureVisibility={totalStudyDisplayFeatures}
          />
          <MemoTopMetrics metrics={demoMetrics} />
          <MemoStudyCalendar
            dailyStudyData={calendarData}
            currentDate={calendarDate}
            setCurrentDate={setCalendarDate}
            summarySlots={summarySlots}
            metricValues={metricValues}
            summaryMetricLoading={metricLoading}
            onSummarySlotSelect={handleSummarySlotSelect}
            onSummarySlotReorder={handleSummarySlotReorder}
            selectedSlotId={selectedSummarySlotId}
            isEditing={isSummaryEditing}
          />
        </div>
        <div className="rounded-3xl border border-white/10 bg-black/60 p-6">
          <MemoHabitsCard demoStats={demoProductivityStats} />
        </div>
      </div>
    ),
    [
      calendarData,
      calendarDate,
      demoMetrics,
      demoProductivityStats,
      totalStudyDisplayFeatures,
      setCalendarDate,
      summarySlots,
      metricValues,
      metricLoading,
      handleSummarySlotSelect,
      handleSummarySlotReorder,
      isSummaryEditing,
    ],
  );

  const stages: StageConfig[] = useMemo(
    () => [
      {
        title: 'Track Time With Intention',
        subtitle: 'Bring focus to every minute you learn.',
        description:
          'Start, pause, and reflect on real study sessions. The timer keeps your pace, while todos and notes collect what matters for review.',
        icon: IconClock,
        primaryLabel: 'Track',
        secondaryLabel: 'Sessions',
        content: trackTimePanel,
      },
      {
        title: 'Track Knowledge Depth',
        subtitle: 'Visualise the topics that shape your expertise.',
        description:
          'Nyfic keeps each topic connected to meaningful metrics, so you can see where you are confident and where you should reinforce.',
        icon: IconBook,
        primaryLabel: 'Explore',
        secondaryLabel: 'Topics',
        content: topicDepthPanel,
      },
      {
        title: 'Turn Insight Into Strategy',
        subtitle: 'Your habits, decoded through data.',
        description:
          'Understand how you learn best. See momentum, spot patterns, then schedule the next milestone.',
        icon: IconLayoutDashboard,
        primaryLabel: 'Understand',
        secondaryLabel: 'Dashboard',
        content: dashboardInsightsPanel,
      },
    ],
    [
      dashboardInsightsPanel,
      topicDepthPanel,
      trackTimePanel,
    ],
  );

  const activeStageConfig = stages[activeStage] ?? stages[0];
  const ActiveIcon = activeStageConfig?.icon ?? IconClock;

  useEffect(() => {
    if (!isDesktop || !stages.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = stageRefs.current.findIndex((stage) => stage === entry.target);
          if (index >= 0) {
            setActiveStage((prev) => (prev === index ? prev : index));
          }
        });
      },
      { threshold: 0.55, rootMargin: '0px 0px -40% 0px' },
    );

    const targets = stageRefs.current.filter(
      (stage): stage is HTMLElement => Boolean(stage),
    );
    targets.forEach((stage) => observer.observe(stage));

    return () => {
      targets.forEach((stage) => observer.unobserve(stage));
      observer.disconnect();
    };
  }, [isDesktop, stages.length]);

  return (
    <HowItWorksDemoProviders>
      <div className="relative min-h-screen w-full mt-40 text-white">
        <section className="relative overflow-hidden border-b border-white/10 bg-gradient-to-b from-black/60 to-black/20">
          <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-4 py-24 text-center sm:px-6">
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">
              <span className="font-bold text-pink">Nyfic.</span> {heroCopy.headline}
            </h1>
            <p className="max-w-3xl text-base text-white/70 sm:text-lg">
              {heroCopy.description}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/signup">
                <CustomButton
                  sx={{
                    bgcolor: 'var(--color-pink)',
                    color: 'var(--color-black)',
                    borderColor: 'var(--color-pink)',
                    px: 3,
                    py: 1.5,
                    fontSize: '1rem',
                    '&:hover': { opacity: 0.9, bgcolor: 'var(--color-pink)' },
                  }}
                >
                  Start free
                </CustomButton>
              </Link>
              <Link href="#intro">
                <CustomButton
                  sx={{
                    bgcolor: 'transparent',
                    color: 'var(--color-pink)',
                    borderColor: 'var(--color-pink)',
                    px: 3,
                    py: 1.5,
                    fontSize: '1rem',
                    '&:hover': { opacity: 0.9, bgcolor: 'transparent' },
                  }}
                >
                  Watch 60-sec intro
                </CustomButton>
              </Link>
            </div>
            <p className="max-w-xl text-sm text-white/50 sm:text-base">
              {heroCopy.guidance}
            </p>
          </div>
        </section>

        <div className="hidden gap-12 px-4 pb-32 pt-20 sm:px-6 lg:grid lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1.4fr)] lg:gap-16">
          <div className="flex flex-col gap-20">
            <div className="sticky top-24 z-[2] rounded-3xl border border-white/10 bg-black/40 p-6 backdrop-blur">
              <div className="flex items-center gap-4">
                <motion.div
                  key={`header-icon-${activeStage}`}
                  className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink/25 text-pink"
                  variants={headerIconVariants}
                  initial="initial"
                  animate="animate"
                >
                  <ActiveIcon size={26} />
                </motion.div>
                <div className="flex flex-col">
                  <motion.span
                    key={`header-primary-${activeStage}`}
                    className="text-xs font-semibold uppercase tracking-[0.35em] text-white/60"
                    variants={headerPrimaryVariants}
                    initial="initial"
                    animate="animate"
                  >
                    {activeStageConfig?.primaryLabel ?? ''}
                  </motion.span>
                  <motion.span
                    key={`header-secondary-${activeStage}`}
                    className="text-3xl font-bold uppercase tracking-wider text-pink sm:text-4xl"
                    variants={headerSecondaryVariants}
                    initial="initial"
                    animate="animate"
                  >
                    {activeStageConfig?.secondaryLabel ?? ''}
                  </motion.span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-24">
              {stages.map((stage, index) => {
                const Icon = stage.icon;
                const isActive = activeStage === index;
                return (
                    <article
                      key={stage.title}
                      id={`how-it-works-stage-${index}`}
                      ref={(el) => {
                        stageRefs.current[index] = el;
                      }}
                    className={`relative flex min-h-[60vh] flex-col justify-center rounded-3xl border border-white/10 p-6 transition-all duration-500 backdrop-blur ${isActive ? 'bg-white/10 text-white scale-103' : 'bg-white/5 text-white/70 scale-100'
                      }`}
                  >
                    <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-pink/20 text-pink">
                      <Icon size={26} />
                    </div>
                    <h2 className="text-2xl font-semibold sm:text-3xl">{stage.title}</h2>
                    <p className="mt-2 text-base font-medium text-white/70 sm:text-lg">{stage.subtitle}</p>
                    <p className="mt-4 text-sm text-white/60 sm:text-base">{stage.description}</p>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="relative">
            <div className="sticky top-24 h-[75vh] rounded-[32px] border border-white/10 bg-black/60 p-4 sm:p-6 shadow-[0_30px_60px_rgba(0,0,0,0.35)] backdrop-blur">
              <div className="relative h-full overflow-hidden rounded-[28px]">
                {stages.map((stage, index) => {
                  const isActivePanel = activeStage === index;
                  return (
                    <MotionPanel
                      key={`${stage.title}-panel`}
                      variants={panelVariants}
                      custom={index - activeStage}
                      initial="inactive"
                      animate={isActivePanel ? 'active' : 'inactive'}
                      className="absolute inset-0 flex h-full w-full flex-col overflow-y-auto rounded-[28px] bg-black/30 px-3 py-4 shadow-inner sm:px-6 sm:py-6"
                    >
                      {stage.content}
                    </MotionPanel>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-12 px-4 py-20 sm:px-6 lg:hidden">
          {stages.map((stage) => {
            const Icon = stage.icon;
            return (
              <section key={`mobile-${stage.title}`} className="space-y-6">
                <div className="rounded-3xl border border-white/10 bg-black/40 p-6 backdrop-blur">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink/20 text-pink">
                      <Icon size={22} />
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.35em] text-white/60">
                        {stage.primaryLabel}
                      </p>
                      <p className="text-2xl font-bold uppercase text-pink">{stage.secondaryLabel}</p>
                    </div>
                  </div>
                  <h3 className="text-xl font-semibold text-white">{stage.title}</h3>
                  <p className="mt-2 text-sm text-white/70">{stage.subtitle}</p>
                  <p className="mt-3 text-sm text-white/60">{stage.description}</p>
                </div>
                <div className="rounded-3xl border border-white/10 bg-black/50 p-4 sm:p-6">
                  {stage.content}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </HowItWorksDemoProviders>
  );
};

export default HowItWorksShowcase;
