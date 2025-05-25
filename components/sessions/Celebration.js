"use client";

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { IconTrophy, IconX } from '@tabler/icons-react';
import { IconButton } from '@mui/material';

const Celebration = ({ isVisible, onClose }) => {
  return (
    <AnimatePresence mode="wait">
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 flex items-center justify-center"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.8 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-black"
            onClick={onClose}
          />

          {/* Content */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 20 }}
            transition={{ 
              type: "spring", 
              damping: 20, 
              stiffness: 300,
              duration: 0.3
            }}
            className="relative z-10 text-center"
          >
            <motion.div
              initial={{ y: -20, opacity: 0, scale: 0.5 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -20, opacity: 0, scale: 0.5 }}
              transition={{ 
                delay: 0.2, 
                type: "spring",
                duration: 0.3
              }}
              className="mb-6"
            >
              <IconTrophy size={64} className="text-pink mx-auto" />
            </motion.div>

            <motion.h2
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ 
                delay: 0.3,
                duration: 0.3
              }}
              className="text-3xl font-bold text-white mb-4"
            >
              Great Job!
            </motion.h2>

            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ 
                delay: 0.4,
                duration: 0.3
              }}
              className="text-white/60 mb-8"
            >
              You&apos;ve completed your study session. Keep up the amazing work!
            </motion.p>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ 
                delay: 0.5,
                duration: 0.3
              }}
              className="flex justify-center gap-4"
            >
              <IconButton
                onClick={onClose}
                sx={{
                  color: 'white',
                  '&:hover': {
                    color: 'pink',
                    transform: 'scale(1.1)',
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  },
                  transition: 'all 0.2s ease-in-out',
                }}
              >
                <IconX size={24} />
              </IconButton>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Celebration; 