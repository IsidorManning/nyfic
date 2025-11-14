"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import {
  IconArrowRight,
  IconChecks,
  IconCircle,
  IconSparkles,
  IconTargetArrow,
  IconWriting,
  IconPlayerPlay,
  IconChartHistogram,
} from "@tabler/icons-react";
import clsx from "clsx";
import { CustomBox, CustomButton, CustomTypography } from "@/components/ui";
import type { NormalizedOnboardingProgress, OnboardingStep } from "@/lib/services/onboardingProgress";

interface OnboardingJourneyOverlayProps {
  isVisible: boolean;
  progress: NormalizedOnboardingProgress;
  onLaunchFeedback: () => void;
  onGoToTopics: () => void;
  onGoToSessions: () => void;
  onGoToStats: () => void;
}

type JourneyStep = {
  id: OnboardingStep;
  eyebrow: string;
  title: string;
  description: string;
  actionLabel: string;
  reward: string;
  onAction: () => void;
  icon: React.ReactNode;
};

const StepIcon: React.FC<{ completed: boolean; stepId: OnboardingStep }> = ({ completed, stepId }) =>
  completed ? (
    <span
      data-step-icon={stepId}
      className="flex h-6 w-10 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 shadow-[0_10px_30px_rgba(16,185,129,0.25)]"
    >
      <IconChecks size={20} />
    </span>
  ) : (
    <span
      data-step-icon={stepId}
      className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/70"
    >
      <IconCircle size={16} />
    </span>
  );

const stepVariants = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
};

const rewardVariants = {
  initial: { opacity: 0, scale: 0.9, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.95, y: -8 },
};

const MotionSection = motion(CustomBox);
const MotionCard = motion(CustomBox);

const OnboardingJourneyOverlay: React.FC<OnboardingJourneyOverlayProps> = ({
  isVisible,
  progress,
  onLaunchFeedback,
  onGoToTopics,
  onGoToSessions,
  onGoToStats,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const steps: JourneyStep[] = useMemo(
    () => [
      {
        id: "feedback",
        eyebrow: "Step 1",
        title: "Set your goal",
        description: "Tell Nyfic what you want to achieve so guidance feels personal.",
        actionLabel: progress.steps.feedback.completed ? "Edit your study goals" : "Share your focus",
        reward: "Goal locked in. Amazing clarity!",
        onAction: onLaunchFeedback,
        icon: <IconTargetArrow size={20} />,
      },
      {
        id: "topic",
        eyebrow: "Step 2",
        title: "Create your first topic",
        description: "Describe what you're studying and why it matters.",
        actionLabel: progress.steps.topic.completed ? "Review topics" : "Create a topic",
        reward: "Quick Start unlocked. You're taking action!",
        onAction: onGoToTopics,
        icon: <IconWriting size={20} />,
      },
      {
        id: "session",
        eyebrow: "Step 3",
        title: "Start your first session",
        description: "Kick off a guided focus block to build momentum.",
        actionLabel: progress.steps.session.completed ? "Open timer" : "Start a session",
        reward: "Calendar unlocked. The streak begins!",
        onAction: onGoToSessions,
        icon: <IconPlayerPlay size={20} />,
      },
      {
        id: "stats",
        eyebrow: "Step 4",
        title: "See your progress",
        description: "Check your stats and celebrate the wins.",
        actionLabel: progress.steps.stats.completed ? "View analytics" : "Show me the insights",
        reward: "Analytics unlocked. Start iterating!",
        onAction: onGoToStats,
        icon: <IconChartHistogram size={20} />,
      },
    ],
    [
      onGoToSessions,
      onGoToStats,
      onGoToTopics,
      onLaunchFeedback,
      progress.steps.feedback.completed,
      progress.steps.topic.completed,
      progress.steps.session.completed,
      progress.steps.stats.completed,
    ],
  );

  useEffect(() => {
    if (!isVisible) return;
    const node = containerRef.current;
    if (!node) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".onboarding-journey-step",
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          ease: "power3.out",
          duration: 0.6,
          stagger: 0.08,
        },
      );
    }, node);

    return () => {
      ctx.revert();
    };
  }, [isVisible, steps.length]);

  useEffect(() => {
    if (!isVisible) return;
    const ctx = gsap.context(() => {
      steps.forEach((step) => {
        const iconSelector = `[data-step-icon="${step.id}"] svg`;
        if (progress.steps[step.id].completed) {
          gsap.to(iconSelector, {
            rotate: 0,
            scale: 1,
            opacity: 1,
            duration: 0.35,
            ease: "back.out(2)",
          });
        } else {
          gsap.to(iconSelector, {
            rotate: -18,
            scale: 0.85,
            opacity: 0.6,
            duration: 0.25,
            ease: "power2.inOut",
          });
        }
      });
    }, containerRef);

    return () => ctx.revert();
  }, [
    isVisible,
    steps,
    progress.steps.feedback.completed,
    progress.steps.topic.completed,
    progress.steps.session.completed,
    progress.steps.stats.completed,
    progress.steps
  ]);

  const allDone = useMemo(
    () =>
      progress.steps.feedback.completed &&
      progress.steps.topic.completed &&
      progress.steps.session.completed &&
      progress.steps.stats.completed,
    [
      progress.steps.feedback.completed,
      progress.steps.topic.completed,
      progress.steps.session.completed,
      progress.steps.stats.completed,
    ],
  );

  if (!isVisible || allDone) {
    return null;
  }

  return (
    <MotionSection
      ref={containerRef}
      component="section"
      bordered
      sx={{
        position: "relative",
        mt: 4,
        overflow: "hidden",
        borderRadius: 6,
        p: { xs: 3, md: 5 },
      }}
      initial={{ opacity: 0, y: -18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      <div className="pointer-events-none absolute -left-40 top-6 h-56 w-56 rounded-full bg-pink/20 blur-[120px]" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-48 w-48 rounded-full" />
      <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent opacity-70" />
      <div className="relative flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div>
          <CustomTypography
            variant="caption"
            color="text.secondary"
            sx={{ letterSpacing: "0.42em", textTransform: "uppercase" }}
          >
            Unlock your dashboard
          </CustomTypography>
          <CustomTypography
            variant="h5"
            sx={{ mt: 2, display: "flex", alignItems: "center", gap: 1 }}
          >
            Follow the path to get started
            <IconArrowRight size={24} className="text-pink" />
          </CustomTypography>
          <CustomTypography variant="body2" color="text.secondary" sx={{ mt: 2, maxWidth: 600 }}>
            Hit each milestone to reveal more of Nyfic. Every step adds a new capability and a little win.
          </CustomTypography>
        </div>
      </div>

      <div className="relative mt-8 grid grid-cols-1 gap-5 md:grid-cols-4 md:gap-6">
        {steps.map((step) => {
          const completed = progress.steps[step.id].completed;
          return (
            <MotionCard
              key={step.id}
              variants={stepVariants}
              className="onboarding-journey-step"
              bordered
              sx={{
                position: "relative",
                display: "flex",
                flexDirection: "column",
                gap: 3,
                minHeight: { xs: 300, md: 320 },
                borderRadius: 6,
                bgcolor: completed ? "rgba(16,185,129,0.14)" : "rgba(255,255,255,0.06)",
                color: completed ? "#e8fff4" : "white",
                boxShadow: "0 18px 60px -38px rgba(12,12,17,0.95)",
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <CustomTypography
                    variant="caption"
                    color="text.secondary"
                    sx={{ letterSpacing: "0.48em", textTransform: "uppercase" }}
                  >
                    {step.eyebrow}
                  </CustomTypography>
                  <CustomTypography variant="h6" sx={{ mt: 1 }}>
                    {step.title}
                  </CustomTypography>
                </div>
                <StepIcon completed={completed} stepId={step.id} />
              </div>
              <div className="flex items-start gap-3 text-sm">
                <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/90">
                  {step.icon}
                </span>
                <CustomTypography variant="body2" color="text.secondary">
                  {step.description}
                </CustomTypography>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {completed ? (
                  <motion.div
                    key="reward"
                    className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white/85"
                    variants={rewardVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                  >
                    <IconSparkles size={16} />
                    {step.reward}
                  </motion.div>
                ) : (
                  <motion.div
                    key="cta"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                  >
                    <CustomButton
                      onClick={step.onAction}
                      sx={{
                        width: "100%",
                        bgcolor: "var(--color-pink)",
                        color: "var(--color-black)",
                        fontWeight: 600,
                        borderRadius: "9999px",
                        borderColor: "var(--color-pink)",
                        "&:hover": { opacity: 0.9, bgcolor: "var(--color-pink)" },
                        py: "9px",
                      }}
                    >
                      {step.actionLabel}
                    </CustomButton>
                  </motion.div>
                )}
              </AnimatePresence>
            </MotionCard>
          );
        })}
      </div>
    </MotionSection>
  );
};

export default OnboardingJourneyOverlay;
