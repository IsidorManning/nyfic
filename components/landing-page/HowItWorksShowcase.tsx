'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import { IconClock, IconBook, IconLayoutDashboard } from '@tabler/icons-react';
import LandingDemoProvider from '@/components/landing-page/LandingDemoProvider';
import { CustomButton } from '@/components/ui';
import DemoStagePanel from '@/components/landing-page/DemoStagePanel';
import LandingTimerPreview from '@/components/landing-page/previews/LandingTimerPreview';
import LandingTopicsPreview from '@/components/landing-page/previews/LandingTopicsPreview';
import LandingDashboardPreview from '@/components/landing-page/previews/LandingDashboardPreview';

type StageConfig = {
  title: string;
  subtitle: string;
  description: string;
  icon: React.ComponentType<any>;
  primaryLabel: string;
  secondaryLabel: string;
  render: (props: StageRendererProps) => React.ReactNode;
  enableLocalOverlays?: boolean;
  scrollBehavior?: 'auto' | 'lock';
};

type StageRendererProps = {
  isActive: boolean;
  hasBeenActive: boolean;
};

const heroCopy = {
  headline: 'Your learning, made measurable.',
  description: 'Nyfic helps you see your growth; one session, one streak, one insight at a time. Designed for learners who treat focus as a craft.',
  guidance:
    'Scroll to see the real tools you will use to capture time, understand progress, and turn study sessions into confident outcomes.',
};

const panelTransition = { duration: 0.55, ease: [0.33, 1, 0.68, 1] };

const resolvePanelDirection = (direction: number) => {
  if (direction === 0) return 1;
  return direction;
};

const panelVariants: Variants = {
  active: {
    opacity: 1,
    y: 0,
    scale: 0.98,
    pointerEvents: 'auto' as const,
    transition: panelTransition,
  },
  inactive: (direction: number) => {
    const motionDirection = resolvePanelDirection(direction);
    return {
      opacity: 0,
      y: motionDirection < 0 ? -8 : 8,
      scale: 1,
      pointerEvents: 'none' as const,
      transition: panelTransition,
    };
  },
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
        render: (props) => <LandingTimerPreview {...props} />,
        enableLocalOverlays: true,
        scrollBehavior: 'lock',
      },
      {
        title: 'Track Knowledge Depth',
        subtitle: 'Visualise the topics that shape your expertise.',
        description:
          'Nyfic keeps each topic connected to meaningful metrics, so you can see where you are confident and where you should reinforce.',
        icon: IconBook,
        primaryLabel: 'Explore',
        secondaryLabel: 'Topics',
        render: (props) => <LandingTopicsPreview {...props} />,
        enableLocalOverlays: true,
      },
      {
        title: 'Turn Insight Into Strategy',
        subtitle: 'Your habits, decoded through data.',
        description:
          'Understand how you learn best. See momentum, spot patterns, then schedule the next milestone.',
        icon: IconLayoutDashboard,
        primaryLabel: 'Understand',
        secondaryLabel: 'Dashboard',
        render: (props) => <LandingDashboardPreview {...props} />,
        enableLocalOverlays: true,
      },
    ],
    [],
  );

  const stageCount = stages.length;
  const activeStageConfig = stages[activeStage] ?? stages[0];
  const ActiveIcon = activeStageConfig?.icon ?? IconClock;
  const [stageDirection, setStageDirection] = useState(0);
  const [visitedStages, setVisitedStages] = useState(() =>
    stages.map((_, index) => index === 0),
  );

  useEffect(() => {
    setVisitedStages((prev) => {
      if (prev[activeStage]) return prev;
      const next = [...prev];
      next[activeStage] = true;
      return next;
    });
  }, [activeStage]);

  const setActiveStageIndex = useCallback(
    (nextIndex: number) => {
      setActiveStage((prev) => {
        const clamped = Math.max(0, Math.min(stageCount - 1, nextIndex));
        if (prev === clamped) return prev;
        setStageDirection(clamped > prev ? 1 : -1);
        return clamped;
      });
    },
    [stageCount],
  );

  useEffect(() => {
    if (!isDesktop || !stages.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = stageRefs.current.findIndex((stage) => stage === entry.target);
          if (index >= 0) {
            setActiveStageIndex(index);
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
  }, [isDesktop, stages.length, setActiveStageIndex]);

  const renderStagePanel = useCallback(
    (stage: StageConfig, index: number, isActivePanel: boolean) => {
      if (!isActivePanel) return null;
      const StageContent = stage.render;
      return (
        <DemoStagePanel
          enableLocalOverlays={stage.enableLocalOverlays ?? false}
          scrollBehavior={stage.scrollBehavior ?? 'auto'}
        >
          {StageContent({
            isActive: isActivePanel,
            hasBeenActive: visitedStages[index] ?? false,
          })}
        </DemoStagePanel>
      );
    },
    [visitedStages],
  );

  return (
    <div className="relative mt-40 w-full min-h-screen text-white">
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

      <LandingDemoProvider>
        {isDesktop ? (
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
                      role="button"
                      tabIndex={0}
                      onClick={() => setActiveStageIndex(index)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          setActiveStageIndex(index);
                        }
                      }}
                      onMouseEnter={() => setActiveStageIndex(index)}
                      className={`relative flex min-h-[60vh] flex-col justify-center rounded-2xl border border-white/10 p-5 transition-all duration-500 backdrop-blur ${isActive ? 'bg-white/10 text-white scale-103' : 'bg-white/5 text-white/70 scale-100'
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
              <div className="sticky top-24 h-[75vh] rounded-[22px] border border-white/10 bg-black/60 p-3 sm:p-4 shadow-[0_30px_60px_rgba(0,0,0,0.35)] backdrop-blur">
                <div className="relative h-full overflow-hidden rounded-[18px]">
                  <AnimatePresence initial={false} custom={resolvePanelDirection(stageDirection)}>
                    {activeStageConfig ? (
                      <MotionPanel
                        key={activeStageConfig.title}
                        variants={panelVariants}
                        custom={stageDirection}
                        initial="inactive"
                        animate="active"
                        exit="inactive"
                        className="absolute inset-0 flex h-full w-full flex-col overflow-y-auto rounded-[18px] bg-black/30 px-2.5 py-3 shadow-inner sm:px-4 sm:py-4"
                      >
                        {renderStagePanel(activeStageConfig, activeStage, true)}
                      </MotionPanel>
                    ) : null}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-10 px-4 py-20 sm:px-6">
            {stages.map((stage, index) => {
              const Icon = stage.icon;
              const isActive = activeStage === index;
              return (
                <section key={`mobile-${stage.title}`} className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setActiveStageIndex(index)}
                    className={`w-full rounded-2xl border border-white/10 bg-black/40 p-5 text-left backdrop-blur transition ${isActive ? 'border-white/20' : ''}`}
                  >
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
                  </button>
                  <AnimatePresence initial={false}>
                    {isActive ? (
                      <motion.div
                        key={`${stage.title}-mobile-panel`}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        transition={{ duration: 0.3 }}
                        className="rounded-2xl border border-white/10 bg-black/50 p-3 sm:p-4"
                      >
                        {renderStagePanel(stage, index, true)}
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </section>
              );
            })}
          </div>
        )}
      </LandingDemoProvider>
    </div>
  );
};

export default HowItWorksShowcase;
