"use client";

import {
  addDays,
  differenceInCalendarDays,
  eachMonthOfInterval,
  eachWeekOfInterval,
  endOfWeek,
  format as formatDate,
  getDay,
  getDaysInMonth,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { alpha } from "@mui/material/styles";
import { DayAggregate, MiniCalendarCell, MonthOverviewSummary, StudySessionRecord, WeekSparklinePoint, YearOverview } from "./types";

type StreakRange = {
  start: Date;
  end: Date;
};

interface BestStreakResult {
  length: number;
  start: Date;
  end: Date;
}

export const formatHoursCompact = (seconds: number) => {
  if (!seconds) return "0m";
  const hours = seconds / 3_600;
  const wholeHours = Math.floor(hours);
  const minutes = Math.round((hours - wholeHours) * 60);
  if (wholeHours === 0) {
    return `${minutes}m`;
  }
  if (minutes === 0) {
    return `${wholeHours}h`;
  }
  return `${wholeHours}h ${minutes}m`;
};

export const calculateBestStreak = (
  dayAggregates: Record<string, DayAggregate>,
): BestStreakResult | null => {
  const keys = Object.keys(dayAggregates).sort();

  let bestLength = 0;
  let currentLength = 0;
  let bestRange: StreakRange | null = null;
  let currentStart: Date | null = null;
  let prevDate: Date | null = null;

  for (const key of keys) {
    const date = new Date(key);

    if (prevDate && differenceInCalendarDays(date, prevDate) === 1) {
      currentLength += 1;
    } else {
      currentLength = 1;
      currentStart = date;
    }

    if (!currentStart) {
      currentStart = date;
    }

    if (currentLength > bestLength && currentStart) {
      bestLength = currentLength;
      bestRange = { start: currentStart, end: date };
    }

    prevDate = date;
  }

  if (!bestRange || bestLength <= 0) {
    return null;
  }

  const { start, end } = bestRange;
  return { length: bestLength, start, end };
};


export const buildSparklineGeometry = (values: number[], width: number, height: number) => {
  if (!values.length) {
    return {
      path: "",
      points: [{ x: 0, y: height }],
    };
  }
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const stepX = values.length > 1 ? width / (values.length - 1) : width;

  const points = values.map((value, index) => {
    const x = values.length > 1 ? index * stepX : width / 2;
    const normalized = range ? (value - min) / range : 0;
    const y = height - normalized * height;
    return { x, y: Number.isFinite(y) ? y : height };
  });

  const path = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`).join(" ");

  return { path, points };
};

export const createYearOverview = (
  currentDate: Date,
  yearRangeStart: Date,
  yearRangeEnd: Date,
  dayAggregates: Record<string, DayAggregate>,
  topicTotals: Map<string, number>,
  totalActiveSeconds: number,
  totalSessions: number,
): YearOverview | null => {
  const monthsOfYear = eachMonthOfInterval({ start: yearRangeStart, end: yearRangeEnd });
  if (!monthsOfYear.length) return null;

  type MonthBucket = {
    totalSeconds: number;
    sparkline: number[];
    studyDays: Set<string>;
    topicTotals: Map<string, number>;
    sessionCount: number;
  };

  const monthBuckets: Record<string, MonthBucket> = {};
  const weekBuckets: Record<string, number> = {};

  Object.entries(dayAggregates).forEach(([dateKey, aggregate]) => {
    const dayDate = new Date(dateKey);
    if (dayDate < yearRangeStart || dayDate > yearRangeEnd) return;

    const monthKey = formatDate(dayDate, "yyyy-MM");
    if (!monthBuckets[monthKey]) {
      monthBuckets[monthKey] = {
        totalSeconds: 0,
        sparkline: Array.from({ length: 5 }, () => 0),
        studyDays: new Set<string>(),
        topicTotals: new Map<string, number>(),
        sessionCount: 0,
      };
    }
    const monthBucket = monthBuckets[monthKey]!;
    monthBucket.totalSeconds += aggregate.activeSeconds;
    monthBucket.studyDays.add(dateKey);
    const sparkIndex = Math.min(4, Math.floor((dayDate.getDate() - 1) / 7));
    if (!monthBucket.sparkline[sparkIndex]) {
      monthBucket.sparkline[sparkIndex] = 0
    }
    monthBucket.sparkline[sparkIndex] += aggregate.activeSeconds;
    aggregate.topics.forEach((value, topic) => {
      monthBucket.topicTotals.set(topic, (monthBucket.topicTotals.get(topic) ?? 0) + value);
    });
    monthBucket.sessionCount += aggregate.sessionCount;

    const weekKey = formatDate(startOfWeek(dayDate, { weekStartsOn: 0 }), "yyyy-MM-dd");
    weekBuckets[weekKey] = (weekBuckets[weekKey] ?? 0) + aggregate.activeSeconds;
  });

  const months = monthsOfYear.map<MonthOverviewSummary>((monthDate) => {
    const key = formatDate(monthDate, "yyyy-MM");
    const bucket = monthBuckets[key];
    const topTopicsDetailed = bucket
      ? [...bucket.topicTotals.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name, seconds]) => ({ name, seconds }))
      : [];
    return {
      key,
      label: formatDate(monthDate, "MMM"),
      date: monthDate,
      totalSeconds: bucket?.totalSeconds ?? 0,
      topTopic: topTopicsDetailed[0]?.name ?? null,
      topTopicsDetailed,
      sparkline: bucket ? [...bucket.sparkline] : Array.from({ length: 5 }, () => 0),
      studyDays: bucket ? bucket.studyDays.size : 0,
      daysInMonth: getDaysInMonth(monthDate),
      sessionCount: bucket?.sessionCount ?? 0,
    };
  });

  const studyDaysCount = months.reduce((sum, month) => sum + month.studyDays, 0);

  const weeks = eachWeekOfInterval(
    { start: startOfWeek(yearRangeStart), end: endOfWeek(yearRangeEnd) },
    { weekStartsOn: 0 },
  );
  const weekSparkline = weeks.map((weekStart) => {
    const key = formatDate(weekStart, "yyyy-MM-dd");
    return { key, start: weekStart, seconds: weekBuckets[key] ?? 0 };
  });

  const sortedTopics = [...topicTotals.entries()].sort((a, b) => b[1] - a[1]);
  type DayAggregateEntry = [string, DayAggregate];
  const bestDayEntry = (() => {
    const entries = Object.entries(dayAggregates).filter(([key]) => {
      const dayDate = new Date(key);
      return dayDate >= yearRangeStart && dayDate <= yearRangeEnd;
    }) as DayAggregateEntry[];
    if (!entries.length) return null;
    entries.sort((a, b) => b[1].activeSeconds - a[1].activeSeconds);
    return entries[0] ?? null;
  })();

  let bestDay: {
    date: Date;
    seconds: number;
    topic: string | null;
  } | null = null;

  if (bestDayEntry && bestDayEntry[1].activeSeconds > 0) {
    const [dateKey, stats] = bestDayEntry;

    const topicEntries = stats.topics
      ? [...stats.topics.entries()]
      : [];

    const topTopic =
      topicEntries.length > 0
        ? topicEntries.sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
        : null;

    bestDay = {
      date: new Date(dateKey),
      seconds: stats.activeSeconds,
      topic: topTopic,
    };
  }

  const bestStreak = calculateBestStreak(dayAggregates);

  const mostProductiveMonth = months.reduce<MonthOverviewSummary | null>((best, month) => {
    if (!best || month.totalSeconds > best.totalSeconds) return month;
    return best;
  }, null);

  const mostConsistentMonth = months.reduce<MonthOverviewSummary | null>((best, month) => {
    if (month.studyDays === 0) return best;
    if (!best) return month;
    const ratio = month.daysInMonth ? month.studyDays / month.daysInMonth : 0;
    const bestRatio = best.daysInMonth ? best.studyDays / best.daysInMonth : 0;
    return ratio > bestRatio ? month : best;
  }, null);

  return {
    months,
    weekSparkline,
    topTopics: sortedTopics.slice(0, 3).map(([name, seconds]) => ({ name, seconds })),
    totalSeconds: totalActiveSeconds,
    totalSessions,
    studyDaysCount,
    totalDays: differenceInCalendarDays(yearRangeEnd, yearRangeStart) + 1,
    bestStreak,
    bestDay,
    mostProductiveMonth,
    mostConsistentMonth,
  };
};

export const buildMiniMonthCalendar = (
  monthDate: Date,
  timezone: string,
  dayAggregates: Record<string, DayAggregate>,
): { cells: MiniCalendarCell[]; maxSeconds: number } => {
  const firstDay = getDay(startOfMonth(monthDate));
  const daysInMonth = getDaysInMonth(monthDate);
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;
  const cells: MiniCalendarCell[] = [];
  let maxSeconds = 0;

  for (let index = 0; index < totalCells; index += 1) {
    const dayNumber = index - firstDay + 1;
    if (dayNumber < 1 || dayNumber > daysInMonth) {
      cells.push({
        key: `mini-placeholder-${index}`,
        date: null,
        label: "",
        seconds: 0,
        sessionCount: 0,
        isPlaceholder: true,
      });
      continue;
    }
    const date = new Date(monthDate.getFullYear(), monthDate.getMonth(), dayNumber);
    const key = formatInTimeZone(date, timezone, "yyyy-MM-dd");
    const aggregate = dayAggregates[key];
    const seconds = aggregate?.activeSeconds ?? 0;
    maxSeconds = Math.max(maxSeconds, seconds);
    cells.push({
      key,
      date,
      label: dayNumber.toString(),
      seconds,
      sessionCount: aggregate?.sessionCount ?? 0,
      isPlaceholder: false,
    });
  }

  return { cells, maxSeconds };
};

export const getIntensityColor = (color: string, intensity: number) => alpha(color, intensity);
