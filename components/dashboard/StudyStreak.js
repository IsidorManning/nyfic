"use client";
import React, { useMemo, useState, useCallback } from 'react';
import clsx from 'clsx';
import {
  IconFlame,
  IconTrendingUp,
  IconShieldHalf,
  IconSun,
  IconMoonStars,
  IconSparkles,
} from '@tabler/icons-react';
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
import { ChartTooltipSurface, CustomBox, CustomButton, InfoDropdown } from '@/components/ui';
import UpgradeNotice from '../UpgradeNotice';
import { useTheme } from '@mui/material';

const DAY_MS = 24 * 60 * 60 * 1000;

const milestoneTargets = [
  3, 5, 7, 10, 14, 21, 25, 30, 45, 50, 60, 75, 90, 100, 120, 150, 180, 200, 240, 275, 300, 365, 500,
];

const streakQuotes = [
  { min: 200, text: '🔥 Legendary run — you are rewriting your limits.' },
  { min: 150, text: 'Ultra endurance mode unlocked. Stay in the arena.' },
  { min: 100, text: 'Triple digits. The habit is now identity.' },
  { min: 75, text: 'You are carrying championship energy.' },
  { min: 50, text: 'This streak is now a personal franchise.' },
  { min: 25, text: 'Momentum is compounding. Double down.' },
  { min: 10, text: 'Two weeks strong — the groove is real.' },
  { min: 5, text: 'Five in a row. Spark ignited — keep feeding it.' },
  { min: 0, text: 'Day one energy — light the fuse.' },
];

const rangeOptions = [
  { value: '30d', label: '30 days', days: 30 },
  { value: '3m', label: '3 months', days: 90 },
  { value: '6m', label: '6 months', days: 180 },
  { value: '12m', label: '12 months', days: 365 },
];

const monthRangeBuckets = {
  '3m': 3,
  '6m': 6,
  '12m': 12,
};

const generatePlaceholderTrend = (days) => {
  const checkpoints = 6;
  const now = new Date();
  const gap = Math.max(Math.floor(days / checkpoints), 1);
  return Array.from({ length: checkpoints }).map((_, idx) => {
    const date = new Date(now);
    date.setDate(now.getDate() - gap * (checkpoints - idx - 1));
    const level = Math.max(idx - 1, 0) + idx;
    return {
      date: date.toISOString(),
      ts: date.getTime(),
      currentStreak: level,
    };
  });
};

const StudyStreak = ({
  currentStreak = 0,
  longestStreak = 0,
  streakHistory = [],
  plan = '',
  freezeSummary = null,
}) => {
  const theme = useTheme()
  const heroAccent = '#FF8B37';
  const accentColor = theme.palette.primary.main;
  const hasStreak = currentStreak > 0;
  const particles = useMemo(
    () => Array.from({ length: 8 }).map(() => ({ x: Math.random() * 38 - 19 })),
    [],
  );
  const heroQuote = useMemo(() => {
    const fallback = streakQuotes[streakQuotes.length - 1]?.text;
    return streakQuotes.find((quote) => currentStreak >= quote.min)?.text ?? fallback;
  }, [currentStreak]);
  const [range, setRange] = useState(rangeOptions[0].value);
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

  const selectedRange = useMemo(
    () => rangeOptions.find((option) => option.value === range) ?? rangeOptions[0],
    [range],
  );
  const selectedRangeDays = selectedRange.days;
  const renderTrendTooltip = useCallback(
    ({ active, payload, label }) => {
      if (!active || !payload?.length) return null;
      const ts = typeof label === 'number' ? label : payload[0]?.payload?.ts;
      const date = ts ? new Date(ts) : null;
      if (!date || Number.isNaN(date.getTime())) return null;

      const rangeFormat =
        selectedRangeDays > 45
          ? { month: 'long', year: 'numeric' }
          : { month: 'short', day: 'numeric' };
      const formattedDate = date.toLocaleDateString('en-US', rangeFormat);

      const getNumericValue = (entry) => {
        const value = entry?.value ?? entry?.payload?.[entry?.dataKey ?? ''];
        if (typeof value === 'number') return value;
        const parsed = Number(value ?? 0);
        return Number.isFinite(parsed) ? parsed : 0;
      };

      const actualEntry = payload.find((entry) => entry?.dataKey === 'currentStreak' && entry.value != null);
      const projectedEntry = payload.find((entry) => entry?.dataKey === 'projectedStreak' && entry.value != null);

      const actualValue = actualEntry ? getNumericValue(actualEntry) : null;
      const projectedValue = projectedEntry ? getNumericValue(projectedEntry) : null;
      const primaryValue = actualValue ?? projectedValue ?? 0;
      const primaryLabel = actualValue != null ? 'Current streak' : 'Projected';

      return (
        <ChartTooltipSurface className="min-w-[160px]">
          <div className="text-[11px] text-white/60">{formattedDate}</div>
          <div className="mt-1 text-base font-semibold text-white">
            {primaryValue}d {primaryLabel.toLowerCase()}
          </div>
          {actualValue != null && projectedValue != null ? (
            <div className="mt-0.5 text-[11px] text-white/60">Projected: {projectedValue}d</div>
          ) : null}
        </ChartTooltipSurface>
      );
    },
    [selectedRangeDays],
  );

  const normalizedHistory = useMemo(() => {
    const records = new Map();

    (streakHistory ?? []).forEach((point) => {
      const dateValue =
        point?.date ??
        point?.day ??
        point?.bucketDate ??
        point?.bucket_date ??
        point?.label ??
        point?.bucket ??
        point?.created_at;

      const parsed = dateValue ? new Date(dateValue) : null;
      if (!parsed || Number.isNaN(parsed.getTime())) return;

      const ts = parsed.getTime();
      const dayKey = parsed.toISOString().slice(0, 10);
      records.set(dayKey, {
        date: parsed.toISOString(),
        ts,
        currentStreak: Number(point?.currentStreak ?? point?.value ?? point?.streak ?? 0),
        dayKey,
      });
    });

    return Array.from(records.values()).sort((a, b) => a.ts - b.ts);
  }, [streakHistory]);

  const historyByDay = useMemo(() => {
    const map = new Map();
    normalizedHistory.forEach((point) => {
      const key = point?.dayKey ?? point?.date?.slice(0, 10);
      if (key) {
        map.set(key, point);
      }
    });
    return map;
  }, [normalizedHistory]);

  const chartWindow = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const monthCount = monthRangeBuckets[range];

    let startDate = new Date(now);
    if (monthCount) {
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0);
      startDate.setMonth(startDate.getMonth() - (monthCount - 1));
    } else {
      startDate = new Date(now.getTime() - (selectedRangeDays - 1) * DAY_MS);
    }
    startDate.setHours(0, 0, 0, 0);

    const endTime = now.getTime();
    const startTime = startDate.getTime();
    const totalDays = Math.max(Math.round((endTime - startTime) / DAY_MS) + 1, 1);

    const data = Array.from({ length: totalDays }).map((_, index) => {
      const day = new Date(startTime + index * DAY_MS);
      day.setHours(0, 0, 0, 0);
      const key = day.toISOString().slice(0, 10);
      const existing = historyByDay.get(key);
      return existing
        ? {
            ...existing,
            date: day.toISOString(),
            ts: day.getTime(),
          }
        : {
            date: day.toISOString(),
            ts: day.getTime(),
            currentStreak: 0,
          };
    });

    return { data, startTime, endTime };
  }, [historyByDay, range, selectedRangeDays]);


  const { data: windowData, startTime, endTime } = chartWindow;

  const monthlySnapshots = useMemo(() => {
    const map = new Map();
    windowData.forEach((point) => {
      const date = new Date(point.ts);
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
      map.set(`${monthStart.getFullYear()}-${monthStart.getMonth()}`, {
        date: monthStart.toISOString(),
        ts: monthStart.getTime(),
        currentStreak: point.currentStreak ?? 0,
      });
    });
    return map;
  }, [windowData]);

  const resolvedRangeData = useMemo(() => {
    const monthCount = monthRangeBuckets[range];
    if (!windowData.length) return [];
    if (!monthCount) return windowData;

    const reference = new Date(endTime);
    reference.setHours(0, 0, 0, 0);
    reference.setDate(1);

    const buckets = [];
    for (let i = monthCount - 1; i >= 0; i -= 1) {
      const bucketStart = new Date(reference);
      bucketStart.setMonth(reference.getMonth() - i);
      bucketStart.setHours(0, 0, 0, 0);
      const key = `${bucketStart.getFullYear()}-${bucketStart.getMonth()}`;
      const snapshot = monthlySnapshots.get(key);
      buckets.push(
        snapshot ?? {
          date: bucketStart.toISOString(),
          ts: bucketStart.getTime(),
          currentStreak: 0,
        },
      );
    }

    return buckets;
  }, [endTime, range, windowData, monthlySnapshots]);

  const hasHistoryData = normalizedHistory.length > 0;
  const showPlaceholderTrend = !hasHistoryData;
  const baseChartData = showPlaceholderTrend
    ? generatePlaceholderTrend(selectedRangeDays)
    : resolvedRangeData;

  const formatXAxisTick = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    if (selectedRangeDays <= 45) {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    if (selectedRangeDays <= 180) {
      return date.toLocaleDateString('en-US', { month: 'short' });
    }
    return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  };

  const projection = useMemo(() => {
    if (!baseChartData.length) return null;

    const anchor = baseChartData[baseChartData.length - 1];
    const increment = Math.max(Math.round(selectedRangeDays * 0.02), 1);
    const referenceValue = anchor.currentStreak ?? 0;

    // project 30 days in future but clamp to endTime (so it stays inside window)
    const projectedTs = Math.min(
      (anchor.ts ?? new Date(anchor.date).getTime()) + 30 * DAY_MS,
      endTime,
    );

    return {
      futureTs: projectedTs,
      futureValue: Math.max(referenceValue + increment, referenceValue + 1),
    };
  }, [baseChartData, selectedRangeDays, endTime]);

  const chartSeries = useMemo(() => {
    if (!baseChartData.length) return [];

    if (!projection) return baseChartData;

    const anchorIndex = baseChartData.length - 1;

    const extended = baseChartData.map((point, idx) => ({
      ...point,
      projectedStreak: idx === anchorIndex ? point.currentStreak : null,
    }));

    extended.push({
      date: new Date(projection.futureTs).toISOString(),
      ts: projection.futureTs,
      currentStreak: null,
      projectedStreak: projection.futureValue,
    });

    return extended;
  }, [baseChartData, projection]);


  const firstValue = baseChartData[0]?.currentStreak ?? 0;
  const lastValue = baseChartData[baseChartData.length - 1]?.currentStreak ?? 0;
  const trendDelta = Math.round(lastValue - firstValue);
  const trendNote = showPlaceholderTrend
    ? 'Your trend will grow as you log more sessions.'
    : trendDelta > 0
      ? `Your trend is improving (+${trendDelta}d in this window).`
      : trendDelta < 0
        ? `Tiny dip of ${Math.abs(trendDelta)}d — close it with today's focus block.`
        : 'Steady line — log a short win to bend it upward.';
  const trendNoteClass = showPlaceholderTrend
    ? 'text-white/70'
    : trendDelta > 0
      ? 'text-emerald-300'
      : 'text-amber-200';

  const nextMilestone =
    milestoneTargets.find((target) => target > currentStreak) ?? currentStreak + 25;
  const daysToMilestone = Math.max(nextMilestone - currentStreak, 0);
  const milestoneProgress = nextMilestone ? Math.min(currentStreak / nextMilestone, 1) : 0;
  const curvedMilestoneProgress = Math.pow(milestoneProgress, 0.85);
  const milestoneWidth = `${Math.min(curvedMilestoneProgress * 100, 100)}%`;
  const nearMilestone = hasStreak && daysToMilestone <= 1;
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
    <CustomBox
      bordered
      sx={{
        p: { xs: 2.8, md: 4 },
        borderRadius: 5,
        borderColor: 'rgba(255,255,255,0.12)',
        background: 'linear-gradient(135deg, #040404 0%, #080708 60%, rgba(255,139,55,0.15) 120%)',
        boxShadow: '0 40px 120px rgba(0,0,0,0.55)',
        overflow: 'hidden',
      }}
      className="mb-2"
    >
      <div className="relative">
        <motion.div
          className="pointer-events-none absolute -top-12 right-0 h-52 w-52 rounded-full bg-[#ff8b37] opacity-15 blur-[140px]"
          animate={{ opacity: [0.18, 0.4, 0.18], scale: [0.9, 1.1, 0.9] }}
          transition={{ duration: 6, repeat: Infinity }}
        />
        <div className="relative z-10 flex flex-col gap-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch lg:gap-8">
            <div className="relative flex flex-col justify-between gap-5 rounded-[32px] border border-white/15 bg-gradient-to-br from-[#1b1b1d] via-[#101013] to-[#050506] p-6 text-white shadow-[0_20px_60px_rgba(5,6,11,0.9)] lg:w-[43%]">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.35em] text-white/70">
                  <span>Current streak</span>
                  <CustomTooltip
                    content="Consecutive days with at least one logged study session."
                    icon
                  />
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] tracking-[0.2em]">
                    {hasStreak ? 'Legend energy' : 'Warm-up mode'}
                  </span>
                </div>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="relative mx-auto sm:mx-0">
                    {hasStreak && (
                      <motion.div
                        className="absolute -inset-3 rounded-full bg-gradient-to-br from-[rgba(255,139,55,0.4)] via-transparent to-transparent blur-2xl"
                        animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0.25, 0.6] }}
                        transition={{ duration: 3.2, repeat: Infinity }}
                      />
                    )}
                    <div className="relative flex h-32 w-32 items-center justify-center rounded-full border border-white/25 bg-black/60 shadow-inner shadow-black/80">
                      <motion.div
                        animate={{ scale: [1, hasStreak ? 1.08 : 1, 1] }}
                        transition={{ duration: 2.8, repeat: Infinity }}
                        className="text-center"
                      >
                        <p className="text-5xl font-black tracking-tight">
                          {currentStreak}
                        </p>
                      </motion.div>
                      <motion.div
                        className="pointer-events-none absolute inset-4 flex items-center justify-center"
                        animate={{ rotate: hasStreak ? [-6, 5, -6] : 0 }}
                        transition={{ duration: 6, repeat: Infinity }}
                      >
                        <IconFlame
                          size={96}
                          style={{ color: `${heroAccent}D0` }}
                          className="opacity-30"
                        />
                      </motion.div>
                      {hasStreak &&
                        particles.map((p, i) => (
                          <motion.span
                            key={`${p.x}-${i}`}
                            className="absolute bottom-0 h-1 w-1 rounded-full"
                            style={{ x: p.x, backgroundColor: heroAccent }}
                            animate={{ y: -38, opacity: [0.9, 0] }}
                            transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.2 }}
                          />
                        ))}
                    </div>
                  </div>
                  <p className="flex-1 text-base text-white/85">{heroQuote}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-white/70">
                <span className="rounded-full border border-white/20 px-3 py-1">
                  Longest streak: {longestStreak || 0}d
                </span>
                <span className="rounded-full border border-white/20 px-3 py-1">
                  Next goal: {nextMilestone}d
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col rounded-[32px] border border-white/10 bg-[#0A0A0D]/85 p-5 shadow-[0_15px_40px_rgba(0,0,0,0.65)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.35em] text-white/70">
                  <IconTrendingUp size={18} className="text-white/70" />
                  <span>Trend</span>
                </div>
                <div className="flex items-center gap-2">
                  <CustomTooltip
                    content="Zoom out to compare your streak momentum across longer timelines."
                    icon
                  />
                  {rangeOptions.map((option) => {
                    const isActive = range === option.value;
                    return (
                      <CustomButton
                        key={option.value}
                        size="small"
                        onClick={() => setRange(option.value)}
                        sx={{
                          textTransform: 'uppercase',
                          fontSize: '0.62rem',
                          letterSpacing: '0.18em',
                          px: 1.6,
                          py: 0.4,
                          borderRadius: 999,
                          bgcolor: isActive ? accentColor : 'rgba(5,5,7,0.85)',
                          color: isActive ? '#050507' : accentColor,
                          borderColor: accentColor,
                          '&:hover': {
                            bgcolor: isActive ? accentColor : 'rgba(8,8,12,0.9)',
                            color: isActive ? '#050507' : accentColor,
                          },
                        }}
                      >
                        {option.label}
                      </CustomButton>
                    );
                  })}
                </div>
              </div>
              <div className="relative mt-3 h-48 sm:h-56 lg:h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartSeries} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                    <defs>
                      {/* ... gradient same as before ... */}
                    </defs>
                    <XAxis
                      dataKey="ts"
                      type="number"
                      scale="time"
                      domain={[startTime, endTime]}
                      tick={{ fill: '#FFFFFF', fontSize: 10 }}
                      axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                      tickLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                      tickFormatter={formatXAxisTick}
                    />
                    <YAxis
                      domain={[0, 'dataMax + 1']}
                      allowDecimals={false}
                      tick={{ fill: '#FFFFFF', fontSize: 10 }}
                      axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                      tickLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                    />
                    <Tooltip content={renderTrendTooltip} />
                    <Area
                      type="monotone"
                      dataKey="currentStreak"
                      stroke={accentColor}
                      fill="url(#streakArea)"
                      strokeWidth={3}
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="projectedStreak"
                      stroke="rgba(255,255,255,0.6)"
                      fill="none"
                      strokeDasharray="8 6"
                      strokeWidth={2}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>

              </div>
              <p className={clsx('mt-3 text-xs flex items-center gap-2', trendNoteClass)}>
                <IconTrendingUp size={14} />
                {trendNote}
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div
              className="rounded-2xl border p-4"
              style={{
                borderColor: 'rgba(255,255,255,0.08)',
                background: 'rgba(20,20,22,0.92)',
              }}
            >
              <p className="text-[11px] uppercase tracking-[0.25em] text-white/60">Best Run</p>
              <p className="mt-2 text-2xl font-semibold text-white">
                {longestStreak} day{longestStreak === 1 ? '' : 's'}
              </p>
              <p className="mt-2 text-sm text-white/70">{bestComparison}</p>
            </div>

            <div
              className="rounded-2xl border p-4"
              style={{
                borderColor: 'rgba(255,255,255,0.08)',
                background: 'rgba(18,18,20,0.95)',
              }}
            >
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.25em] text-white/70">
                <span>Next Milestone</span>
                <span>{nextMilestone}d</span>
              </div>
              <p className="mt-2 text-2xl font-semibold text-white">
                {daysToMilestone === 0
                  ? 'New target ready'
                  : `${nextMilestone - daysToMilestone}/${nextMilestone}`}
              </p>
              <p className="mt-2 text-sm text-white/75">
                {daysToMilestone === 0
                  ? 'You just crossed your goal — level up the bar.'
                  : `${daysToMilestone} day${daysToMilestone === 1 ? '' : 's'} to go.`}
              </p>
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: milestoneWidth,
                    background: 'linear-gradient(90deg,#FF8B37 0%,#FFB347 100%)',
                    boxShadow: nearMilestone
                      ? '0 0 25px rgba(255,139,55,0.5)'
                      : '0 0 12px rgba(255,139,55,0.35)',
                  }}
                />
              </div>
              {nearMilestone && (
                <p className="mt-2 flex items-center gap-1 text-xs text-white/70">
                  <IconSparkles size={14} className="text-white/70" />
                  One day away — finish strong!
                </p>
              )}
            </div>

            <div
              className="rounded-2xl border p-4"
              style={{
                borderColor: 'rgba(255,255,255,0.08)',
                background: 'rgba(16,16,18,0.95)',
              }}
            >
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.25em] text-white/70">
                <span>Rescue Plan</span>
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/70">
                  {hasFreezeBuffer
                    ? `${remainingThisWeek.total} shield${remainingThisWeek.total === 1 ? '' : 's'}`
                    : 'No shields'}
                </span>
              </div>
              <p className="mt-2 text-sm text-white">{rescueMessage}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-white/75">
                {rescueSuggestions.map((tip, index) => (
                  <li key={`${tip}-${index}`}>{tip}</li>
                ))}
              </ul>
            </div>
          </div>

          <InfoDropdown
            title="Streak repair"
            tooltip={
              <CustomTooltip
                content={
                  <div className="max-w-xs space-y-2 text-left">
                    <p className="text-sm font-semibold text-white">Freeze shields protect your streak when life happens.</p>
                    <div className="space-y-1 text-xs text-gray-200">
                      <p><span className="font-semibold text-pink">Free</span>: Skip any one weekend day per week.</p>
                      <p><span className="font-semibold text-pink">Pro</span>: Skip the full weekend plus one weekday.</p>
                      <p>Allowances refill every Monday. We track each shield you use.</p>
                    </div>
                  </div>
                }
                icon
              />
            }
            subtitle="Use freeze shields to patch over missed days without losing momentum."
            defaultOpen={false}
            tone="panel"
            className="mt-2"
            headerClassName="px-4 py-3 text-white"
            contentClassName="px-0 pt-4"
          >
            <div className="space-y-4">
              <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                <div
                  className="rounded-2xl border p-5"
                  style={{
                    borderColor: 'rgba(255,255,255,0.12)',
                    background: 'linear-gradient(145deg, rgba(18,18,20,0.92), rgba(6,6,8,0.95))',
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.35em] text-white/70">
                      <IconShieldHalf size={18} className="text-white/70" />
                      <span>Streak repair status</span>
                    </div>
                    <span
                      className={clsx(
                        'rounded-full px-3 py-1 text-[11px]',
                        hasFreezeBuffer
                          ? 'bg-emerald-500/15 text-emerald-200'
                          : 'bg-amber-500/15 text-amber-100',
                      )}
                    >
                      {hasFreezeBuffer
                        ? `${remainingThisWeek.total} left`
                        : 'Re-up Monday'}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-white">{statusMessage}</p>
                  <p className="mt-2 text-xs text-white/65">
                    Resets every Monday. You&apos;ve saved {totalUsage.total} day{totalUsage.total === 1 ? '' : 's'} so far.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-white/80">
                    <span className="rounded-full border border-white/20 px-3 py-1">
                      Used this week: {usageThisWeek.total}
                    </span>
                    <span className="rounded-full border border-white/20 px-3 py-1">
                      Remaining this week: {remainingThisWeek.total}
                    </span>
                  </div>
                  {usageThisWeek.total === 0 && (
                    <div className="mt-2 text-[11px] text-emerald-300">
                      No freezes used yet — nice consistency!
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <p className="text-[11px] uppercase tracking-[0.35em] text-white/60">
                    Shield inventory
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-white/20 bg-white/5 p-4 text-white">
                      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-white/70">
                        <IconSun size={18} className="text-white/80" />
                        <span>Weekend</span>
                      </div>
                      <p className="mt-2 text-2xl font-semibold">
                        {usageThisWeek.weekend}/{allowances.weekend}
                      </p>
                      <p className="text-xs text-white/70">Remaining: {weekendRemaining}</p>
                    </div>
                    <div
                      className={clsx(
                        'rounded-2xl border p-4 text-white',
                        hasWeekdayAllowance
                          ? 'border-white/20 bg-white/[0.07]'
                          : 'border-dashed border-white/20 bg-transparent',
                      )}
                    >
                      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-white/70">
                        <IconMoonStars size={18} className="text-white/75" />
                        <span>Weekday</span>
                      </div>
                      <p className="mt-2 text-2xl font-semibold">
                        {hasWeekdayAllowance ? `${usageThisWeek.weekday}/${allowances.weekday}` : '--'}
                      </p>
                      <p className="text-xs text-white/70">
                        {hasWeekdayAllowance ? `Remaining: ${weekdayRemaining}` : 'Pro perk'}
                      </p>
                      {!isProPlan && (
                        <UpgradeNotice
                          message="Upgrade to unlock weekday safety."
                          className="mt-2 text-[11px] text-white/90"
                        />
                      )}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/[0.03] p-4 text-white/90">
                    <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-white/70">
                      <IconSparkles size={18} className="text-white/70" />
                      <span>Milestone boost</span>
                    </div>
                    <p className="mt-2 text-sm">
                      {daysToMilestone === 0
                        ? 'Milestone reached! Next badge is queued.'
                        : `Only ${daysToMilestone} day${daysToMilestone === 1 ? '' : 's'} from the ${nextMilestone}d badge.`}
                    </p>
                    <p className="mt-2 text-xs text-white/60">
                      Shields saved lifetime: {totalUsage.total}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </InfoDropdown>
        </div>
      </div>
    </CustomBox>
  );
};

export default StudyStreak;
