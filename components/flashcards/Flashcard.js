"use client";
import { useState } from 'react';
import { motion } from 'framer-motion';

const cardStyle =
  "absolute inset-0 flex items-center justify-center text-center border border-theme rounded-lg bg-black text-white";

const Flashcard = ({ question, answer }) => {
  const [flipped, setFlipped] = useState(false);

  return (
    <div
      onClick={() => setFlipped((f) => !f)}
      className="relative w-128 h-48 md:h-56 p-8 cursor-pointer perspective-1000 select-none"
    >
      <motion.div
        className="relative w-full h-full preserve-3d"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className={`${cardStyle} backface-hidden`}>{question}</div>
        <div className={`${cardStyle} rotate-y-180 backface-hidden`}>{answer}</div>
      </motion.div>
    </div>
  );
};

export default Flashcard;