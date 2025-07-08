"use client";
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const cardStyle =
  "w-full h-48 md:h-56 flex items-center justify-center text-center border border-theme rounded-lg cursor-pointer select-none";

const Flashcard = ({ question, answer }) => {
  const [flipped, setFlipped] = useState(false);

  return (
    <div
      onClick={() => setFlipped((f) => !f)}
      style={{ perspective: 1000 }}
    >
      <AnimatePresence initial={false} mode="wait">
        {flipped ? (
          <motion.div
            key="answer"
            initial={{ rotateY: -180 }}
            animate={{ rotateY: 0 }}
            exit={{ rotateY: 180 }}
            transition={{ duration: 0.5 }}
            className={`${cardStyle} bg-black text-white backface-hidden`}
          >
            {answer}
          </motion.div>
        ) : (
          <motion.div
            key="question"
            initial={{ rotateY: 180 }}
            animate={{ rotateY: 0 }}
            exit={{ rotateY: -180 }}
            transition={{ duration: 0.5 }}
            className={`${cardStyle} bg-black text-white backface-hidden`}
          >
            {question}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Flashcard;