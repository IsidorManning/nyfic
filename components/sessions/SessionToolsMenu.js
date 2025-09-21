"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  IconClock,
  IconChartBar,
  IconList,
  IconNotes,
  IconListCheck,
  IconChevronDown,
  IconTools,
} from '@tabler/icons-react';
import CustomTooltip from '@/components/CustomTooltip';
import { useTimerPreferences } from '@/lib/timer/context/hooks/useTimerPreferences';

const SessionToolsMenu = ({ onPomodoroClick, onOpenNotes, onOpenTodos, disablePomodoro = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { timerFontColor } = useTimerPreferences();

  const baseItems = [
    { id: 'todos', type: 'button', icon: IconListCheck, onClick: onOpenTodos, tooltip: 'Session todos' },
    { id: 'notes', type: 'button', icon: IconNotes, onClick: onOpenNotes, tooltip: 'Add session notes' },
    { id: 'history', type: 'link', icon: IconList, href: '/history', tooltip: 'View past sessions' },
    { id: 'analytics', type: 'link', icon: IconChartBar, href: '/analytics/#time-analysis', tooltip: 'View study analytics' },
  ];

  const items = disablePomodoro
    ? baseItems.filter((item) => item.id !== 'pomodoro')
    : baseItems;

  const containerVariants = {
    open: {
      transition: { staggerChildren: 0.05 },
    },
    closed: {
      transition: { staggerChildren: 0.05, staggerDirection: -1 },
    },
  };

  const itemVariants = {
    open: { opacity: 1, y: 0 },
    closed: { opacity: 0, y: 10 },
  };

  return (
    <div
      className="relative z-50"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative w-12 h-12 flex items-center justify-center rounded-md"
        style={{ color: timerFontColor }}
      >
        <IconTools
          size={20}
          className={`absolute ${isOpen ? 'opacity-0' : 'opacity-100'} transition-all`}
        />
        <IconChevronDown
          size={20}
          className={`absolute  transition-all rotate-270 ${isOpen ? '!rotate-90 opacity-100' : 'opacity-0'} cursor-pointer`}
        />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="tools"
            initial="closed"
            animate="open"
            exit="closed"
            variants={containerVariants}
            className="absolute left-full top-0 flex flex-row items-center gap-1 py-1 rounded-xl"
            style={{ color: timerFontColor }}
          >
            {items.map((item, idx) => {
              const Icon = item.icon;

              if (item.type === 'link') {
                return (
                  <CustomTooltip title={item.tooltip} key={idx}>
                    <motion.div variants={itemVariants}>
                      <Link
                        href={item.href}
                        className="w-10 h-10 flex items-center justify-center rounded-md transition-colors cursor-pointer"
                      >
                        <Icon size={20} />
                      </Link>
                    </motion.div>
                  </CustomTooltip>
                );
              }

              return (
                <CustomTooltip title={item.tooltip} key={idx}>
                  <motion.div variants={itemVariants}>
                    <button
                      onClick={item.onClick}
                      className="w-10 h-10 flex items-center justify-center rounded-md transition-colors cursor-pointer"
                    >
                      <Icon size={20} />
                    </button>
                  </motion.div>
                </CustomTooltip>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SessionToolsMenu;