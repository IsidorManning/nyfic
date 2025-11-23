"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  IconClock,
  IconNotes,
  IconListCheck,
  IconChevronDown,
  IconTools,
  IconEdit,
  IconChartBar,
} from '@tabler/icons-react';
import CustomTooltip from '@/components/CustomTooltip';
import { useTimerPreferences } from '@/lib/timer/context/hooks/useTimerPreferences';
import { useAuth } from '@/lib/AuthContext';
import { useSessionEngine } from '@/lib/timer/context/SessionEngineProvider';

const SessionToolsMenu = ({
  onPomodoroClick,
  onOpenNotes,
  onOpenTodos,
  disablePomodoro = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const { timerFontColor } = useTimerPreferences();
  const { user } = useAuth() ?? {};
  const { activeSessionId } = useSessionEngine();
  const sessionEditorHref = activeSessionId
    ? `/sessions/editing?select=${encodeURIComponent(activeSessionId)}`
    : '/sessions/editing';

  const baseItems = [
    {
      id: 'todos',
      icon: IconListCheck,
      handler: onOpenTodos,
      tooltip: 'Session todos',
    },
    {
      id: 'notes',
      icon: IconNotes,
      handler: onOpenNotes,
      tooltip: 'Add session notes',
    },
    {
      id: 'pomodoro',
      icon: IconClock,
      handler: onPomodoroClick,
      tooltip: 'Pomodoro focus timer',
      hidden: disablePomodoro,
    },
  ];

  const authenticatedItems = user
    ? [
        {
          id: 'session-editor',
          icon: IconEdit,
          href: sessionEditorHref,
          tooltip: 'Open session editor',
        },
        {
          id: 'analytics',
          icon: IconChartBar,
          href: '/dashboard#study-stats',
          tooltip: 'View study insights',
        },
      ]
    : [];

  const items = [...baseItems, ...authenticatedItems].filter((item) => !item.hidden);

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
        className="relative flex h-12 w-12 items-center justify-center rounded-md"
        style={{ color: timerFontColor }}
      >
        <IconTools
          size={20}
          className={`absolute transition-all ${isOpen ? 'opacity-0' : 'opacity-100'}`}
        />
        <IconChevronDown
          size={20}
          className={`absolute rotate-270 transition-all ${isOpen ? '!rotate-90 opacity-100' : 'opacity-0'} cursor-pointer`}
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
            className="absolute left-full top-0 flex flex-row items-center gap-1 rounded-xl py-1"
            style={{ color: timerFontColor }}
          >
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <CustomTooltip title={item.tooltip} key={item.id}>
                  <motion.div variants={itemVariants}>
                    {item.href ? (
                      <Link
                        href={item.href}
                        className="flex h-10 w-10 items-center justify-center rounded-md transition-colors hover:bg-white/10"
                      >
                        <Icon size={20} />
                      </Link>
                    ) : (
                      <button
                        onClick={() => {
                          if (typeof item.handler === 'function') {
                            item.handler();
                          }
                        }}
                        className="flex h-10 w-10 items-center justify-center rounded-md transition-colors hover:bg-white/10"
                        aria-disabled={typeof item.handler !== 'function'}
                      >
                        <Icon size={20} />
                      </button>
                    )}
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
