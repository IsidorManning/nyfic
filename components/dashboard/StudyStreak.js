"use client";
import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { IconFlame } from "@tabler/icons-react";
import CustomTooltip from "../CustomTooltip";
import Notification from "../Notification";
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
import UpgradeNotice from '../UpgradeNotice';

const StudyStreak = ({
  currentStreak = 0,
  longestStreak = 0,
  streakHistory = [],
  plan = '',
  freezeSummary = null,
}) => {
  const hasStreak = currentStreak > 0;
  const router = useRouter();
  const particles = useMemo(
    () => Array.from({ length: 8 }).map(() => ({ x: Math.random() * 40 - 20 })),
    []
  );
  const [range, setRange] = useState('week');
  const isProPlan = plan === 'pro';

  const normalizeUsage = (usage) => {
    const weekend = usage?.weekend ?? 0;
    const weekday = usage?.weekday ?? 0;
    const total = usage?.total ?? weekend + weekday;
    return { weekend, weekday, total };
  };

  const defaultAllowances = isProPlan ? { weekend: 2, weekday: 1 } : { weekend: 1, weekday: 0 };
  const allowances = freezeSummary?.allowances ?? defaultAllowances;
  const usageThisWeek = normalizeUsage(freezeSummary?.usageThisWeek);
  const computedRemaining = {
    weekend: Math.max(allowances.weekend - usageThisWeek.weekend, 0),
    weekday: Math.max(allowances.weekday - usageThisWeek.weekday, 0),
  };
  const remainingThisWeek = normalizeUsage(freezeSummary?.remainingThisWeek ?? computedRemaining);
  const weekendRemaining = remainingThisWeek.weekend;
  const weekdayRemaining = remainingThisWeek.weekday;
  const totalUsage = normalizeUsage(freezeSummary?.totalUsage);
  const hasWeekdayAllowance = allowances.weekday > 0;
  const statusMessage = isProPlan
    ? 'You can miss both weekend days and one weekday each week without resetting your streak.'
    : 'You can miss any one weekend day each week without resetting your streak.';

  const freezeTooltipContent = (
    <div className="max-w-xs space-y-2">
      <p className="text-sm font-semibold text-white">Freeze shields protect your streak when life happens.</p>
      <div className="space-y-1 text-xs text-gray-200">
        <p><span className="font-semibold text-pink">Free</span>: Skip any one weekend day per week.</p>
        <p><span className="font-semibold text-pink">Pro</span>: Skip the full weekend plus one weekday.</p>
        <p>Allowances refill every Monday. We track each shield you use.</p>
      </div>
    </div>
  );

  const handleUpgradeClick = () => {
    router.push('/pricing');
  };

  const chartData = useMemo(() => {
    const slice = range === 'week' ? 7 : 30;
    return streakHistory.slice(-slice);
  }, [streakHistory, range]);

  return (
    <div className="bg-black rounded-lg p-6 border border-theme mb-2">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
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
              <CustomTooltip content='Number of consecutive days with at least one study session. Keep it up to build habit strength.' icon />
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
        <div className="flex-1 min-w-[220px] h-32 sm:h-40 md:h-52 lg:h-64">
          <div className="flex justify-end gap-2 mb-2 text-xs">
            <CustomTooltip content='Toggle between week and month views to see your study streak trends.' icon />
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
      </div>

      <div className="mt-8 border-t border-white/10 pt-6">
        <div className="space-y-4">
          <div className="rounded-lg border border-white/10 bg-black-2/80 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <span>Streak freeze</span>
              <CustomTooltip content={freezeTooltipContent} icon />
            </div>
            <p className="mt-2 text-xs text-gray-300">
              {statusMessage}
            </p>
            <p className="mt-3 text-[11px] text-gray-500">
              Resets every Monday. You&apos;ve saved {totalUsage.total} day{totalUsage.total === 1 ? '' : 's'} so far.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-md border border-theme/60 bg-black/70 p-3">
                <div className="flex items-baseline justify-between text-white">
                  <span className="text-xs uppercase tracking-wide text-gray-400">Weekend shield</span>
                  <span className="text-lg font-semibold">
                    {usageThisWeek.weekend}/{allowances.weekend}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-gray-400">used this week</p>
                <p className="mt-2 text-xs text-gray-300">
                  Remaining: {weekendRemaining}
                </p>
              </div>
              <div className={`rounded-md border ${hasWeekdayAllowance ? 'border-theme/60 bg-black/70' : 'border-dashed border-pink bg-black/50'} p-3`}>
                <div className="flex items-baseline justify-between text-white">
                  <span className="text-xs uppercase tracking-wide text-gray-400">Weekday shield</span>
                  <span className="text-lg font-semibold">
                    {hasWeekdayAllowance ? `${usageThisWeek.weekday}/${allowances.weekday}` : '--'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-gray-400">
                  {hasWeekdayAllowance ? 'used this week' : 'Pro perk'}
                </p>
                <div className='flex flex-row items-start'>
                  <p className={`mt-2 text-xs ${hasWeekdayAllowance ? 'text-gray-300' : 'text-pink'}`}>
                    {hasWeekdayAllowance
                      ? `Remaining: ${weekdayRemaining}`
                      : ''}
                  </p>
                  {!isProPlan && (
                    <UpgradeNotice
                      message="Upgrade to unlock a weekday safety net."
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-300">
              <span className="rounded-full border border-theme/60 px-3 py-1">
                Used this week: {usageThisWeek.total}
              </span>
              <span className="rounded-full border border-white/20 px-3 py-1">
                Remaining this week: {remainingThisWeek.total}
              </span>
            </div>
            {usageThisWeek.total === 0 && (
              <div className="mt-2 text-[11px] text-green-400">
                No freezes used yet - nice consistency!
              </div>
            )}
          </div>



          {isProPlan && (
            <div className="rounded-lg border border-theme/60 bg-black-2/80 p-4 text-xs text-gray-300">
              <p className="text-sm font-semibold text-white">Pro shielding summary</p>
              <p className="mt-2">
                Weekend shields remaining: {weekendRemaining}
              </p>
              <p className="mt-1">
                Weekday shield remaining: {weekdayRemaining}
              </p>
              <p className="mt-3 text-[11px] text-gray-500">Tip: shields reset every Monday and don&apos;t roll over.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudyStreak;
