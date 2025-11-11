"use client";

import React from "react";
import { motion } from "framer-motion";
import clsx from "clsx";
import { IconHourglassHigh, IconSparkles } from "@tabler/icons-react";

interface OnboardingPlaceholderCardProps {
  title: string;
  message: string;
  hint?: string;
  icon?: React.ReactNode;
  className?: string;
  accent?: "pink" | "emerald" | "blue";
}

const accentClasses: Record<NonNullable<OnboardingPlaceholderCardProps["accent"]>, string> = {
  pink: "border-pink/30 bg-pink/10",
  emerald: "border-emerald-400/30 bg-emerald-400/10",
  blue: "border-sky-400/30 bg-sky-400/10",
};

const shimmerGradient =
  "linear-gradient(120deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.22) 40%, rgba(255,255,255,0.06) 80%)";

const animatedSkeleton = (
  <motion.span
    aria-hidden
    className="absolute inset-0 rounded-[inherit] opacity-60"
    style={{
      backgroundImage: shimmerGradient,
      backgroundSize: "200% 200%",
    }}
    initial={false}
    animate={{
      backgroundPosition: ["0% 50%", "100% 50%"],
    }}
    transition={{
      duration: 4.6,
      ease: "easeInOut",
      repeat: Infinity,
      repeatType: "mirror",
    }}
  />
);

const OnboardingPlaceholderCard: React.FC<OnboardingPlaceholderCardProps> = ({
  title,
  message,
  hint,
  icon,
  className,
  accent = "pink",
}) => {
  const resolvedIcon = icon ?? <IconHourglassHigh size={20} className="text-white/70" />;

  return (
    <motion.div
      className={clsx(
        "relative isolate overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-white shadow-[0_24px_60px_-32px_rgba(12,12,17,0.9)]",
        accentClasses[accent],
        className,
      )}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      {animatedSkeleton}

      <div className="relative flex items-start gap-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-black/40 backdrop-blur">
          {resolvedIcon}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-white/60">{title}</p>
          <p className="mt-2 text-sm text-white/80 md:text-base">{message}</p>
          {hint && (
            <motion.p
              className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-white/70"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.3 }}
            >
              <IconSparkles size={16} className="text-white/60" />
              {hint}
            </motion.p>
          )}
        </div>
      </div>

      <div className="pointer-events-none absolute -top-12 right-0 h-28 w-28 rounded-full bg-white/10 blur-[60px]" />
      <div className="pointer-events-none absolute -bottom-16 left-6 h-32 w-32 rounded-full bg-pink/20 blur-[80px]" />
    </motion.div>
  );
};

export default OnboardingPlaceholderCard;
