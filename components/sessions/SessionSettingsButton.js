import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTimerPreferences } from '@/lib/timer/context/hooks/useTimerPreferences';

const SessionSettingsButton = ({
  icon: Icon,
  showPanel,
  onMouseEnter,
  onMouseLeave,
  panelContent,
  alignLeft = false,
  label = ""
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const timeoutRef = useRef(null);
  const containerRef = useRef(null);
  const { timerFontColor } = useTimerPreferences();

  const handleMouseEnter = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsHovered(true);
    onMouseEnter();
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsHovered(false);
    onMouseLeave();
  };

  const handleTouchStart = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setIsHovered(true);
    onMouseEnter();
  };

  const handleTouchEnd = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setIsHovered(false);
      onMouseLeave();
    }, 1000); // Longer delay for touch devices
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative inline-block"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <button
        className="w-auto ps-4 h-12 rounded-full transition-all duration-200 ease-in-out hover:scale-105 cursor-pointer flex items-center justify-center gap-2"
        style={{ color: timerFontColor }}
      >
        <Icon size={24} />
        {label && <span className="text-sm">{label}</span>}
      </button>

      <AnimatePresence>
        {isHovered && showPanel && (
          <motion.div
            initial={{
              opacity: 0,
              y: 10,
              scale: 0.95
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1
            }}
            exit={{
              opacity: 0,
              y: 10,
              scale: 0.95
            }}
            transition={{
              type: "spring",
              stiffness: 300,
              damping: 30
            }}
            className={`absolute bottom-full mb-2 ${alignLeft ? 'right-0' : 'left-0'} z-50 w-[280px] sm:w-[320px]`}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className="bg-black rounded-lg shadow-xl border border-theme overflow-y-auto overflow-x-hidden max-h-[80vh]">
              {panelContent}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SessionSettingsButton; 