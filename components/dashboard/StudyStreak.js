"use client";
import React, { useMemo, useState } from 'react';
import clsx from 'clsx';
import { IconFlame } from "@tabler/icons-react";
import CustomTooltip from "../CustomTooltip";
import { motion } from 'framer-motion';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { CustomBox, CustomButton, InfoDropdown } from '@/components/ui';
import UpgradeNotice from '../UpgradeNotice';

const milestoneTargets = [3, 5, 7, 10, 14, 21, 30, 45, 60, 90, 120, 180];

const StudyStreak = ({
  currentStreak = 0,
  longestStreak = 0,
  streakHistory = [],
  plan = '',
  freezeSummary = null,
}) => {
  const hasStreak = currentStreak > 0;
  const particles = useMemo(
    () => Array.from({ length: 8 }).map(() => ({ x: Math.random() * 40 - 20 })),
    []
  );
  const [range, setRange] = useState('week');
  const accentColor = 'var(--color-pink)';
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

  const chartData = useMemo(() => {
    const slice = range === 'week' ? 7 : 30;
    return streakHistory.slice(-slice);
  }, [streakHistory, range]);

  const nextMilestone =
    milestoneTargets.find((target) => target > currentStreak) ?? currentStreak + 10;
  const daysToMilestone = Math.max(nextMilestone - currentStreak, 0);
  const milestoneProgress = nextMilestone
    ? Math.min(currentStreak / nextMilestone, 1)
    : 0;
  const deltaFromBest = Math.max(longestStreak - currentStreak, 0);
  const bestComparison = longestStreak
    ? deltaFromBest <= 0
      ? "You're matching your all-time best."
      : `${deltaFromBest} day${deltaFromBest === 1 ? '' : 's'} away from your record.`
    : 'Your record will unlock once you complete a streak.';

  const hasFreezeBuffer = remainingThisWeek.total > 0;
  const rescueMessage = !hasStreak
    ? 'Spark your streak with a 15-minute warm-up session today.'
    : hasFreezeBuffer
      ? `You still have ${remainingThisWeek.total} freeze shield${remainingThisWeek.total === 1 ? '' : 's'} in reserve.`
      : 'No shields left this week — log even a short session to lock the streak.';

  const quickActions = [
    'Run a 10-min recap on your toughest topic.',
    'Schedule tomorrow\'s focus slot before logging off.',
    'Log a guided 25-min Pomodoro sprint.',
    'Write three bullet takeaways from your last session.',
  ];
  const startIndex = currentStreak % quickActions.length;
  const rescueSuggestions = [
    quickActions[startIndex],
    quickActions[(startIndex + 1) % quickActions.length],
  ];

  return (
    <CustomBox bordered sx={{ p: { xs: 3, md: 4 } }} className="mb-2">
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
          <div className="flex flex-1 flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative flex h-24 w-24 items-center justify-center">
              {hasStreak && (
                <motion.div
                  className="absolute inset-0 rounded-full blur-xl"
                  style={{ background: accentColor, opacity: 0.4 }}
                  animate={{ scale: [1, 1.25, 1], opacity: [0.4, 0.2, 0.4] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}
              <IconFlame
                className="h-16 w-16"
                style={{ color: hasStreak ? accentColor : 'var(--color-text-tertiary)' }}
              />
              {hasStreak &&
                particles.map((p, i) => (
                  <motion.span
                    key={`${p.x}-${i}`}
                    className="absolute bottom-0 h-1 w-1 rounded-full"
                    style={{ x: p.x, backgroundColor: accentColor }}
                    animate={{ y: -28, opacity: [0.9, 0] }}
                    transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.18 }}
                  />
                ))}
            </div>
            <div className="flex-1 space-y-2">
              <div className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.3em] text-white/60">
                <span>Current streak</span>
                <CustomTooltip
                  content="Consecutive days with at least one logged study session."
                  icon
                />
              </div>
              <p className="text-4xl font-semibold text-white">
                {currentStreak} day{currentStreak === 1 ? '' : 's'}
              </p>
              <p className="text-sm text-white/70">
                {hasStreak
                  ? `Longest run: ${longestStreak} day${longestStreak === 1 ? '' : 's'}`
                  : 'Start your streak today to build momentum.'}
              </p>
            </div>
          </div>

          <div className="flex-1 rounded-2xl border border-white/10 bg-white/[0.02] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-white/60">
              <span className="font-semibold uppercase tracking-[0.3em]">Trend</span>
              <div className="flex items-center gap-2">
                <CustomTooltip content="Switch the window to inspect the last 7 vs 30 days." icon />
                {['week', 'month'].map((value) => (
                  <CustomButton
                    key={value}
                    size="small"
                    variant={range === value ? 'contained' : 'outlined'}
                    onClick={() => setRange(value)}
                    sx={{
                      textTransform: 'uppercase',
                      fontSize: '0.65rem',
                      letterSpacing: 1,
                      px: 1.5,
                      py: 0.4,
                      bgcolor: range === value ? '#fff' : 'transparent',
                      color: range === value ? '#000' : 'var(--color-text-secondary)',
                      borderColor: range === value ? '#fff' : 'var(--color-border)',
                      '&:hover': {
                        borderColor: '#fff',
                        color: '#fff',
                        bgcolor: 'transparent',
                      },
                    }}
                  >
                    {value === 'week' ? 'Last 7' : 'Last 30'}
                  </CustomButton>
                ))}
              </div>
            </div>
            <div className="mt-2 h-40 sm:h-48 lg:h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#FFFFFF', fontSize: 10 }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.3)' }}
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
                    axisLine={{ stroke: 'rgba(255,255,255,0.3)' }}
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
                    stroke={accentColor}
                    fill="rgba(255,173,195,0.2)"
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: 'var(--color-border)', background: 'var(--surface-panel)' }}
          >
            <p className="text-[11px] uppercase tracking-[0.25em] text-white/60">Best Run</p>
            <p className="mt-2 text-2xl font-semibold text-white">
              {longestStreak} day{longestStreak === 1 ? '' : 's'}
            </p>
            <p className="mt-2 text-sm text-white/70">{bestComparison}</p>
          </div>

          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: 'var(--color-border)', background: 'var(--surface-muted)' }}
          >
            <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.25em] text-white/60">
              <span>Next Milestone</span>
              <span>{nextMilestone}d</span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-white">
              {daysToMilestone === 0
                ? 'New target'
                : `${nextMilestone - daysToMilestone}/${nextMilestone}`}
            </p>
            <p className="mt-2 text-sm text-white/70">
              {daysToMilestone === 0
                ? 'You just crossed your goal — set a higher bar.'
                : `${daysToMilestone} day${daysToMilestone === 1 ? '' : 's'} to go.`}
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full"
                style={{ width: `${milestoneProgress * 100}%`, background: accentColor }}
              />
            </div>
          </div>

          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: 'var(--color-border)', background: 'var(--surface-raised)' }}
          >
            <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.25em] text-white/60">
              <span>Rescue Plan</span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/70">
                {hasFreezeBuffer
                  ? `${remainingThisWeek.total} shield${remainingThisWeek.total === 1 ? '' : 's'}`
                  : 'No shields'}
              </span>
            </div>
            <p className="mt-2 text-sm text-white">{rescueMessage}</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-white/70">
              {rescueSuggestions.map((tip, index) => (
                <li key={`${tip}-${index}`}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>

        <InfoDropdown
          title="Streak repair"
          tooltip={<CustomTooltip content={
            <div className="max-w-xs space-y-2">
              <p className="text-sm font-semibold text-white">Freeze shields protect your streak when life happens.</p>
              <div className="space-y-1 text-xs text-gray-200">
                <p><span className="font-semibold text-pink">Free</span>: Skip any one weekend day per week.</p>
                <p><span className="font-semibold text-pink">Pro</span>: Skip the full weekend plus one weekday.</p>
                <p>Allowances refill every Monday. We track each shield you use.</p>
              </div>
            </div>
          } icon />}
          subtitle="Use freeze shields to patch over missed days without losing momentum."
          defaultOpen
          tone="panel"
          className="mt-2"
          headerClassName="px-4 py-3 text-white"
          contentClassName="px-0 pt-4"
        >
          <div className="space-y-4">
            <div
              className="rounded-lg border p-4"
              style={{
                borderColor: "var(--color-border)",
                background: "var(--surface-raised)",
              }}
            >
              <p className="mt-2 text-xs text-gray-300">
                {statusMessage}
              </p>
              <p className="mt-3 text-[11px] text-gray-500">
                Resets every Monday. You&apos;ve saved {totalUsage.total} day{totalUsage.total === 1 ? '' : 's'} so far.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div
                  className="rounded-md border p-3"
                  style={{
                    borderColor: "var(--color-border)",
                    background: "var(--surface-muted)",
                  }}
                >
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
                <div
                  className={clsx(
                    "rounded-md border p-3",
                    hasWeekdayAllowance ? "" : "border-dashed",
                  )}
                  style={{
                    borderColor: hasWeekdayAllowance ? "var(--color-border)" : "var(--color-border-subtle)",
                    background: hasWeekdayAllowance ? "var(--surface-muted)" : "transparent",
                  }}
                >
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
                <span
                  className="rounded-full border px-3 py-1"
                  style={{ borderColor: "var(--color-border)" }}
                >
                  Used this week: {usageThisWeek.total}
                </span>
                <span
                  className="rounded-full border px-3 py-1"
                  style={{ borderColor: "var(--color-border-subtle)" }}
                >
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
              <div
                className="rounded-lg border p-4 text-xs text-gray-300"
                style={{
                  borderColor: "var(--color-border-subtle)",
                  background: "var(--surface-panel)",
                }}
              >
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
        </InfoDropdown>
      </div>
    </CustomBox>
  );
};

export default StudyStreak;
