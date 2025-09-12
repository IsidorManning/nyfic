"use client";
import React, { useMemo, useState } from 'react';
import { IconFlame } from "@tabler/icons-react";
import InfoTooltip from "../InfoTooltip";
import { motion } from 'framer-motion';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { CustomButton } from '@/components/ui';

const StudyStreak = ({ currentStreak = 0, longestStreak = 0, streakHistory = [] }) => {
  const hasStreak = currentStreak > 0;
  const particles = useMemo(
    () => Array.from({ length: 8 }).map(() => ({ x: Math.random() * 40 - 20 })),
    []
  );
  const [range, setRange] = useState('week');

  const chartData = useMemo(() => {
    const slice = range === 'week' ? 7 : 30;
    return streakHistory.slice(-slice);
  }, [streakHistory, range]);

  return (
    <div className="bg-black rounded-lg p-6 border border-theme flex items-center justify-between mb-8">
      <div className="flex items-center">
        <div className="relative w-24 h-24 flex items-center justify-center mx-4">
          {hasStreak && (
            <motion.div
              className="absolute inset-0 bg-orange-500 rounded-full blur-xl"
              animate={{ scale: [1, 1.2, 1], opacity: [0.6, 0.4, 0.6] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          <IconFlame className={`w-20 h-20 ${hasStreak ? 'text-orange-500' : 'text-tertiary'}`} />
          {hasStreak &&
            particles.map((p, i) => (
              <motion.span
                key={i}
                className="absolute bottom-0 left-1/2 w-1 h-1 bg-orange-400 rounded-full"
                style={{ x: p.x }}
                animate={{ y: -30, opacity: [0.8, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
              />
            ))}
        </div>
        <div className="text-left ml-2">
          <div className="text-orange-500 font-medium flex items-center gap-1">
            <h3 className={`${hasStreak ? 'text-orange-500' : 'text-tertiary'}`}>
              Current Streak
            </h3>
            <InfoTooltip>
              Number of consecutive days with at least one study session. Keep it up to build habit strength.
            </InfoTooltip>
          </div>
          <div className="text-white text-3xl font-bold">
            {currentStreak} day{currentStreak === 1 ? '' : 's'}
          </div>
          <div className={`${hasStreak ? 'text-tertiary' : 'text-pink'} text-xs mt-1`}>
            {hasStreak
              ? `Longest streak: ${longestStreak} day${longestStreak === 1 ? '' : 's'}`
              : 'Start your streak today!'}
          </div>
        </div>
      </div>
      <div className="ml-8 flex-1 min-w-[200px] h-32 sm:h-40 md:h-52 lg:h-64">
        <div className="flex justify-end gap-2 mb-2 text-xs">
          <InfoTooltip>
            Toggle between week and month views to see your study streak trends.
          </InfoTooltip>
          <CustomButton
            size="small"
            onClick={() => setRange('week')}
            sx={{
              px: 1.5,
              py: 0.5,
              bgcolor: range === 'week' ? '#f97316' : 'transparent',
              color: range === 'week' ? 'black' : '#CEABB1',
              borderColor: range === 'week' ? '#f97316' : '#CEABB1',
              '&:hover': {
                bgcolor: 'transparent',
                color: "#f97316",
                borderColor: '#f97316',
              }
            }}
          >
            Week
          </CustomButton>
          <CustomButton
            size="small"
            onClick={() => setRange('month')}
            sx={{
              px: 1.5,
              py: 0.5,
              bgcolor: range === 'month' ? '#f97316' : 'transparent',
              color: range === 'month' ? 'black' : '#CEABB1',
              borderColor: range === 'month' ? '#f97316' : '#CEABB1',
              '&:hover': {
                bgcolor: 'transparent',
                color: "#f97316",
                borderColor: '#f97316',
              }
            }}
          >
            Month
          </CustomButton>
        </div>
        <div className="w-full h-[calc(100%-1.75rem)]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
              <XAxis
                dataKey="date"
                tick={{ fill: '#FFFFFF', fontSize: 10 }}
                axisLine={{ stroke: '#f97316' }}
                tickFormatter={(d) =>
                  new Date(d).toLocaleDateString('en-US',
                    range === 'week'
                      ? { weekday: 'short' }
                      : { month: 'short', day: 'numeric' }
                  )
                }
              />
              <YAxis
                domain={[0, 'dataMax + 1']}
                allowDecimals={false}
                tick={{ fill: '#FFFFFF', fontSize: 10 }}
                axisLine={{ stroke: '#FFFFFF' }}
                tickFormatter={(v) => `${v}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-bg-secondary)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '4px',
                  color: 'var(--color-text-primary)',
                  fontSize: 10,
                }}
                labelFormatter={(d) =>
                  new Date(d).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })
                }
                formatter={(value) => [`${value}d`, 'Streak']}
              />
              <Area
                type="monotone"
                dataKey="currentStreak"
                stroke="#f97316"
                fill="rgba(249,115,22,0.3)"
                strokeWidth={2}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div >
  );
};

export default StudyStreak;