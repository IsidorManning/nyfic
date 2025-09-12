"use client";
import { motion } from "framer-motion";

const dotTransition = {
  duration: 1,
  repeat: Infinity,
  ease: "easeInOut",
};

const Dot = ({ delay = 0 }) => (
  <motion.span
    className="w-1.5 h-1.5 bg-current rounded-full"
    animate={{ opacity: [0.3, 1, 0.3] }}
    transition={{ ...dotTransition, delay }}
  />
);

export default function AILoadingIndicator({ text = "" }) {
  return (
    <div className="flex items-center space-x-1 text-white">
      {text && (
        <motion.span
          className="mr-2"
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={dotTransition}
        >
          {text}
        </motion.span>
      )}
      <Dot />
      <Dot delay={0.2} />
      <Dot delay={0.4} />
    </div>
  );
}