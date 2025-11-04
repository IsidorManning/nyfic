import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { IconChecks, IconCircle, IconPlayerPlay, IconX } from "@tabler/icons-react";
import { CustomButton } from "@/components/ui";
import type { NormalizedOnboardingProgress } from "@/lib/services/onboardingProgress";

interface OnboardingChecklistOverlayProps {
  isVisible: boolean;
  progress: NormalizedOnboardingProgress;
  onLaunchFeedback: () => void;
  onGoToTopics: () => void;
  onGoToSessions: () => void;
  onGoToStats: () => void;
  onDismiss: () => void;
}

const statusIcon = (completed: boolean) =>
  completed ? (
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
      <IconChecks size={18} />
    </span>
  ) : (
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-white/70">
      <IconCircle size={14} />
    </span>
  );

const OnboardingChecklistOverlay: React.FC<OnboardingChecklistOverlayProps> = ({
  isVisible,
  progress,
  onLaunchFeedback,
  onGoToTopics,
  onGoToSessions,
  onGoToStats,
  onDismiss,
}) => {
  const steps = [
    {
      id: "feedback",
      title: "Tell us what you'd like to get out of Nyfic",
      description: "Helps personalize your dashboard nudges.",
      actionLabel: progress.steps.feedback.completed ? "View response" : "Share preferences",
      completed: progress.steps.feedback.completed,
      onClick: onLaunchFeedback,
    },
    {
      id: "topic",
      title: "Create your first topic",
      description: "Track what you're studying and why it matters.",
      actionLabel: progress.steps.topic.completed ? "View topics" : "Add a topic",
      completed: progress.steps.topic.completed,
      onClick: onGoToTopics,
    },
    {
      id: "session",
      title: "Start a focus session",
      description: "Feel the momentum with a guided timer.",
      actionLabel: progress.steps.session.completed ? "Open timer" : "Start now",
      completed: progress.steps.session.completed,
      onClick: onGoToSessions,
    },
    {
      id: "stats",
      title: "Finish & view your stats",
      description: "Celebrate the win and learn from your data.",
      actionLabel: progress.steps.stats.completed ? "View analytics" : "Go to stats",
      completed: progress.steps.stats.completed,
      onClick: onGoToStats,
    },
  ];

  const allDone = steps.every((step) => step.completed);

  return (
    <AnimatePresence>
      {isVisible && !allDone && (
        <motion.div
          className="relative mb-10 w-full"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/5 via-transparent to-white/5 p-6 shadow-[0_24px_60px_-32px_rgba(12,12,17,0.8)] backdrop-blur-lg md:p-7">
            <div className="absolute inset-0 pointer-events-none opacity-40">
              <div className="absolute -left-16 top-6 h-32 w-32 rounded-full bg-pink/20 blur-[80px]" />
              <div className="absolute -top-10 right-0 h-28 w-28 rounded-full bg-emerald-400/10 blur-[70px]" />
            </div>

            <div className="relative flex items-start justify-between gap-4 pb-6">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-white/60">Start Strong</p>
                <h2 className="mt-2 text-2xl font-semibold text-white md:text-[26px]">
                  Your path to feeling at home in Nyfic
                </h2>
                <p className="mt-2 text-sm text-white/70 md:text-base">
                  Hit these quick steps to unlock a dashboard that reflects your goals.
                </p>
              </div>
              <button
                type="button"
                onClick={onDismiss}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:scale-105 hover:text-white"
                aria-label="Dismiss onboarding checklist"
              >
                <IconX size={16} />
              </button>
            </div>

            <div className="relative grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => (
                <div
                  key={step.id}
                  className={`flex flex-col gap-3 rounded-2xl border p-4 transition ${
                    step.completed
                      ? "border-emerald-400/30 bg-emerald-400/10"
                      : "border-white/10 bg-black/40"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {statusIcon(step.completed)}
                    <span className="text-sm font-semibold text-white/90">{step.title}</span>
                  </div>
                  <p className="text-xs text-white/60">{step.description}</p>
                  <CustomButton
                    onClick={step.onClick}
                    startIcon={!step.completed ? <IconPlayerPlay size={16} /> : undefined}
                    sx={{
                      mt: "auto",
                      bgcolor: step.completed ? "rgba(255,255,255,0.07)" : "var(--color-pink)",
                      color: step.completed ? "rgba(255,255,255,0.8)" : "var(--color-black)",
                      borderColor: step.completed ? "rgba(255,255,255,0.2)" : "var(--color-pink)",
                      fontWeight: 600,
                      "&:hover": {
                        opacity: 0.92,
                        bgcolor: step.completed ? "rgba(255,255,255,0.1)" : "var(--color-pink)",
                      },
                    }}
                  >
                    {step.actionLabel}
                  </CustomButton>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default OnboardingChecklistOverlay;


