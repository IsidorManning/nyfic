import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const RechartCustomTooltip = ({ active, payload, label, formatter }) => {
  if (!active || !payload || !payload.length) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
        transition={{ duration: 0.2 }}
        className="bg-black/90 p-3 border border-theme rounded-lg shadow-xl backdrop-blur-sm"
        style={{
          backgroundColor: 'rgba(10, 10, 10, 0.95)',
          border: '1px solid rgba(255, 255, 255, 0.25)',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          backdropFilter: 'blur(8px)',
        }}
      >
        {label && (
          <p className="text-white font-medium mb-1">{label}</p>
        )}
        {payload.map((entry, index) => (
          <p 
            key={index} 
            className="text-white/60 text-sm"
            style={{ color: entry.color || 'rgba(255, 255, 255, 0.6)' }}
          >
            {entry.name}: {formatter ? formatter(entry.value) : entry.value}
          </p>
        ))}
      </motion.div>
    </AnimatePresence>
  );
};

export default RechartCustomTooltip; 