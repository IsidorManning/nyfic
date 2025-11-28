"use client";

import React from "react";
import { AnimatePresence, motion, type MotionStyle } from "framer-motion";

interface OnboardingGateProps {
  unlocked: boolean;
  placeholder: React.ReactNode;
  children: React.ReactNode;
  id?: string;
  className?: string;
  contentClassName?: string;
  contentStyle?: React.CSSProperties;
  minHeight?: React.CSSProperties["minHeight"];
  disableAnimations?: boolean;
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
  minHeight,
  disableAnimations = false,
}) => {
  const resolvedStyle: React.CSSProperties = { ...(contentStyle ?? {}) };
  const motionStyle = resolvedStyle as MotionStyle;
  if (minHeight != null && resolvedStyle.minHeight == null) {
    resolvedStyle.minHeight = minHeight;
  }

  if (disableAnimations) {
    return (
      <div id={id} className={className}>
        <div className={contentClassName} style={resolvedStyle}>
          {unlocked ? children : placeholder}
        </div>
      </div>
    );
  }

  return (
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
            style={motionStyle}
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
            style={motionStyle}
          >
            {placeholder}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default OnboardingGate;
