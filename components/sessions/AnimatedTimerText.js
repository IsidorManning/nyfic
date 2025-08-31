"use client";

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const AnimatedTimerText = ({ timeString, className = "", style }) => {
  return (
    <span className={`${className} inline-flex`} style={style}>
      {timeString.split("").map((char, idx) => {
        if (char === ":") {
          return (
            <span key={`colon-${idx}`} className="inline-block">
              {char}
            </span>
          );
        }
        return (
          <span key={idx} className="relative inline-block w-[0.6em] text-center">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={char}
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ duration: 0.25 }}
                className="absolute inset-0"
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
};

export default AnimatedTimerText;