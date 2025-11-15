"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";

interface OnboardingGateProps {
  unlocked: boolean;
  placeholder: React.ReactNode;
  children: React.ReactNode;
  id?: string;
  className?: string;
  contentClassName?: string;
  contentStyle?: React.CSSProperties;
}

const blurTransition = {
  duration: 0.4,
  ease: "easeOut",
};

const OnboardingGate: React.FC<OnboardingGateProps> = ({
  unlocked,
  placeholder,
  children,
  id,
  className,
  contentClassName,
  contentStyle,
}) => (
  <div id={id} className={className}>
    <AnimatePresence mode="wait">
      {unlocked ? (
        <motion.div
          key="unlocked"
          initial={{ opacity: 0, filter: "blur(12px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          exit={{ opacity: 0, filter: "blur(6px)" }}
          transition={blurTransition}
          className={contentClassName}
          style={contentStyle}
        >
          {children}
        </motion.div>
      ) : (
        <motion.div
          key="locked"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={blurTransition}
          className={contentClassName}
          style={contentStyle}
        >
          {placeholder}
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

export default OnboardingGate;
