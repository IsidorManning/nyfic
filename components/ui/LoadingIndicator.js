"use client";
import React from "react";
import { motion } from "framer-motion";

const DOT_COUNT = 8;
const dots = Array.from({ length: DOT_COUNT });

export default function LoadingIndicator({ dotSize = 8, radius = 30 }) {
  return (
    <div className="flex items-center justify-center p-20 h-full w-full relative">
      {dots.map((_, i) => {
        const angle = (360 / DOT_COUNT) * i;
        const x = radius * Math.cos((angle * Math.PI) / 180);
        const y = radius * Math.sin((angle * Math.PI) / 180);

        return (
          <motion.div
            key={i}
            // Remove the dynamic Tailwind classes for width/height:
            className="absolute bg-pink rounded-full"
            style={{
              width: `${dotSize}px`,
              height: `${dotSize}px`,
              top: `calc(50% + ${y}px)`,
              left: `calc(50% + ${x}px)`,
              transform: "translate(-50%, -50%)",
            }}
            animate={{
              scale: [1, 1.4, 1],
              opacity: [0.6, 1, 0.6],
            }}
            transition={{
              duration: 1.2,
              delay: i * 0.1,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        );
      })}
    </div>
  );
}
