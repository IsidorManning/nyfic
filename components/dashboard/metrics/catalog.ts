"use client";

import type { IconProps } from "@tabler/icons-react";
import type React from "react";
import { format } from "date-fns";
import {
  IconAward,
  IconBook,
  IconClock,
  IconClockPlay,
  IconFlame,
  IconListNumbers,
  IconTarget,
  IconUsersGroup,
} from "@tabler/icons-react";

export const DASHBOARD_METRIC_SLOT_TYPES = {
  HERO_STRIP: "HERO_STRIP",
  CALENDAR_SUMMARY: "CALENDAR_SUMMARY",
  QUICK_STATS: "QUICK_STATS",
  HABITS: "HABITS",
} as const;

export type DashboardMetricSlotType =
  (typeof DASHBOARD_METRIC_SLOT_TYPES)[keyof typeof DASHBOARD_METRIC_SLOT_TYPES];

export const DASHBOARD_METRIC_KEYS = {
  STREAK_DAYS: "STREAK_DAYS",
  TODAY_TIME: "TODAY_TIME",
  TOTAL_SESSIONS: "TOTAL_SESSIONS",
  COMMUNITY_HOURS: "COMMUNITY_HOURS",
  LEVEL: "LEVEL",
  WEEK_TOP_TOPIC: "WEEK_TOP_TOPIC",
  WEEK_TOTAL_TIME: "WEEK_TOTAL_TIME",
  BEST_STREAK: "BEST_STREAK",
  MONTH_TOP_TOPIC: "MONTH_TOP_TOPIC",
  MONTH_TOTAL_TIME: "MONTH_TOTAL_TIME",
  MONTH_SESSION_COUNT: "MONTH_SESSION_COUNT",
  MONTH_ACTIVE_DAYS: "MONTH_ACTIVE_DAYS",
  MONTH_AVG_SESSION_LENGTH: "MONTH_AVG_SESSION_LENGTH",
  MONTH_FOCUS_QUALITY: "MONTH_FOCUS_QUALITY",
  MONTH_BEST_DAY: "MONTH_BEST_DAY",
  FOCUS_QUALITY: "FOCUS_QUALITY",
  AVERAGE_SESSION_LENGTH: "AVERAGE_SESSION_LENGTH",
  MOST_PRODUCTIVE_DAY: "MOST_PRODUCTIVE_DAY",
  PEAK_STUDY_HOUR: "PEAK_STUDY_HOUR",
  AVERAGE_DAILY_TIME: "AVERAGE_DAILY_TIME",
} as const;

export type DashboardMetricKey =
  (typeof DASHBOARD_METRIC_KEYS)[keyof typeof DASHBOARD_METRIC_KEYS];

export type DashboardMetricGroup = "Daily" | "Weekly" | "Monthly" | "Lifetime";

export type DashboardMetricFormat =
  | "duration"
  | "count"
  | "topic"
  | "streak"
  | "percentage"
  | "weekday"
  | "time"
  | "text"
  | "level";

type MetricIconComponent = React.ComponentType<IconProps>;

export interface MetricDefinition {
  key: DashboardMetricKey;
  label: string;
  description: string;
  group: DashboardMetricGroup;
  format: DashboardMetricFormat;
  allowedSlots: readonly DashboardMetricSlotType[];
  icon?: MetricIconComponent;
}

export type DashboardMetricValues = Partial<Record<DashboardMetricKey, unknown>>;

const heroOnly = [DASHBOARD_METRIC_SLOT_TYPES.HERO_STRIP] as const;
const calendarOnly = [DASHBOARD_METRIC_SLOT_TYPES.CALENDAR_SUMMARY] as const;
const quickStatsOnly = [DASHBOARD_METRIC_SLOT_TYPES.QUICK_STATS] as const;
const shared = [
  DASHBOARD_METRIC_SLOT_TYPES.HERO_STRIP,
  DASHBOARD_METRIC_SLOT_TYPES.CALENDAR_SUMMARY,
  DASHBOARD_METRIC_SLOT_TYPES.QUICK_STATS,
  DASHBOARD_METRIC_SLOT_TYPES.HABITS,
] as const;

export const METRICS: Record<DashboardMetricKey, MetricDefinition> = {
  [DASHBOARD_METRIC_KEYS.STREAK_DAYS]: {
    key: DASHBOARD_METRIC_KEYS.STREAK_DAYS,
    label: "Current streak",
    description: "Consecutive study days logged.",
    group: "Daily",
    format: "streak",
    allowedSlots: shared,
    icon: IconFlame,
  },
  [DASHBOARD_METRIC_KEYS.TODAY_TIME]: {
    key: DASHBOARD_METRIC_KEYS.TODAY_TIME,
    label: "Today",
    description: "Active focus time recorded today.",
    group: "Daily",
    format: "duration",
    allowedSlots: shared,
    icon: IconClockPlay,
  },
  [DASHBOARD_METRIC_KEYS.TOTAL_SESSIONS]: {
    key: DASHBOARD_METRIC_KEYS.TOTAL_SESSIONS,
    label: "All sessions",
    description: "Lifetime number of sessions.",
    group: "Lifetime",
    format: "count",
    allowedSlots: shared,
    icon: IconListNumbers,
  },
  [DASHBOARD_METRIC_KEYS.COMMUNITY_HOURS]: {
    key: DASHBOARD_METRIC_KEYS.COMMUNITY_HOURS,
    label: "Community",
    description: "Live community focus total.",
    group: "Daily",
    format: "duration",
    allowedSlots: shared,
    icon: IconUsersGroup,
  },
  [DASHBOARD_METRIC_KEYS.LEVEL]: {
    key: DASHBOARD_METRIC_KEYS.LEVEL,
    label: "Level",
    description: "Levels increase every 10 hours of total study time.",
    group: "Lifetime",
    format: "level",
    allowedSlots: quickStatsOnly,
    icon: IconAward,
  },
  [DASHBOARD_METRIC_KEYS.WEEK_TOP_TOPIC]: {
    key: DASHBOARD_METRIC_KEYS.WEEK_TOP_TOPIC,
    label: "Top topic this week",
    description: "Where you spent the most time over the last 7 days.",
    group: "Weekly",
    format: "topic",
    allowedSlots: quickStatsOnly,
    icon: IconBook,
  },
  [DASHBOARD_METRIC_KEYS.WEEK_TOTAL_TIME]: {
    key: DASHBOARD_METRIC_KEYS.WEEK_TOTAL_TIME,
    label: "Last 7 days",
    description: "Focus time recorded over the last week.",
    group: "Weekly",
    format: "duration",
    allowedSlots: shared,
  },
  [DASHBOARD_METRIC_KEYS.BEST_STREAK]: {
    key: DASHBOARD_METRIC_KEYS.BEST_STREAK,
    label: "Best streak",
    description: "Longest run ever achieved.",
    group: "Lifetime",
    format: "streak",
    allowedSlots: shared,
  },
  [DASHBOARD_METRIC_KEYS.MONTH_TOP_TOPIC]: {
    key: DASHBOARD_METRIC_KEYS.MONTH_TOP_TOPIC,
    label: "Top topic this month",
    description: "Topic with the most active minutes in the selected range.",
    group: "Monthly",
    format: "topic",
    allowedSlots: calendarOnly,
  },
  [DASHBOARD_METRIC_KEYS.MONTH_TOTAL_TIME]: {
    key: DASHBOARD_METRIC_KEYS.MONTH_TOTAL_TIME,
    label: "Total time this month",
    description: "Active focus time inside the selected range.",
    group: "Monthly",
    format: "duration",
    allowedSlots: calendarOnly,
  },
  [DASHBOARD_METRIC_KEYS.MONTH_SESSION_COUNT]: {
    key: DASHBOARD_METRIC_KEYS.MONTH_SESSION_COUNT,
    label: "Sessions this month",
    description: "Sessions logged in the selected range.",
    group: "Monthly",
    format: "count",
    allowedSlots: calendarOnly,
  },
  [DASHBOARD_METRIC_KEYS.MONTH_ACTIVE_DAYS]: {
    key: DASHBOARD_METRIC_KEYS.MONTH_ACTIVE_DAYS,
    label: "Active days",
    description: "Days with focus time inside the selected range.",
    group: "Monthly",
    format: "count",
    allowedSlots: calendarOnly,
  },
  [DASHBOARD_METRIC_KEYS.MONTH_AVG_SESSION_LENGTH]: {
    key: DASHBOARD_METRIC_KEYS.MONTH_AVG_SESSION_LENGTH,
    label: "Avg session length",
    description: "Average active duration per session in the range.",
    group: "Monthly",
    format: "duration",
    allowedSlots: calendarOnly,
  },
  [DASHBOARD_METRIC_KEYS.MONTH_FOCUS_QUALITY]: {
    key: DASHBOARD_METRIC_KEYS.MONTH_FOCUS_QUALITY,
    label: "Focus quality",
    description: "Active minutes vs total logged time in the range.",
    group: "Monthly",
    format: "percentage",
    allowedSlots: calendarOnly,
  },
  [DASHBOARD_METRIC_KEYS.MONTH_BEST_DAY]: {
    key: DASHBOARD_METRIC_KEYS.MONTH_BEST_DAY,
    label: "Best day",
    description: "Day with the highest total focus minutes.",
    group: "Monthly",
    format: "text",
    allowedSlots: calendarOnly,
  },
  [DASHBOARD_METRIC_KEYS.FOCUS_QUALITY]: {
    key: DASHBOARD_METRIC_KEYS.FOCUS_QUALITY,
    label: "Focus percentage",
    description: "Active (non-break) time divided by total session time.",
    group: "Weekly",
    format: "percentage",
    allowedSlots: shared,
    icon: IconTarget,
  },
  [DASHBOARD_METRIC_KEYS.AVERAGE_SESSION_LENGTH]: {
    key: DASHBOARD_METRIC_KEYS.AVERAGE_SESSION_LENGTH,
    label: "Avg session length",
    description: "Average session duration across all history.",
    group: "Lifetime",
    format: "duration",
    allowedSlots: shared,
  },
  [DASHBOARD_METRIC_KEYS.MOST_PRODUCTIVE_DAY]: {
    key: DASHBOARD_METRIC_KEYS.MOST_PRODUCTIVE_DAY,
    label: "Most productive day",
    description: "Weekday when you log the most focus time.",
    group: "Weekly",
    format: "weekday",
    allowedSlots: shared,
  },
  [DASHBOARD_METRIC_KEYS.PEAK_STUDY_HOUR]: {
    key: DASHBOARD_METRIC_KEYS.PEAK_STUDY_HOUR,
    label: "Peak study hour",
    description: "Hour when you usually record the most progress.",
    group: "Weekly",
    format: "time",
    allowedSlots: shared,
  },
  [DASHBOARD_METRIC_KEYS.AVERAGE_DAILY_TIME]: {
    key: DASHBOARD_METRIC_KEYS.AVERAGE_DAILY_TIME,
    label: "Avg daily study time",
    description: "Average focus duration per active day.",
    group: "Lifetime",
    format: "duration",
    allowedSlots: shared,
    icon: IconClock,
  },
};

export const getMetricDefinitionsForSlot = (slotType: DashboardMetricSlotType) =>
  Object.values(METRICS).filter((metric) => metric.allowedSlots.includes(slotType));

const WEEKDAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const formatDuration = (secondsInput?: unknown) => {
  const seconds = typeof secondsInput === "number" ? Math.max(0, Math.floor(secondsInput)) : 0;
  if (seconds <= 0) return "0m";
  const hours = Math.floor(seconds / 3_600);
  const minutes = Math.floor((seconds % 3_600) / 60);
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  return `${seconds}s`;
};

const formatPercentage = (value?: unknown) => {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  const normalized = value > 1 ? value : value * 100;
  return `${Math.round(normalized)}%`;
};

const formatWeekday = (value?: unknown) => {
  if (typeof value !== "number") return "—";
  return WEEKDAY_LABELS[value] ?? "—";
};

const formatHour = (value?: unknown) => {
  if (typeof value !== "number" || value < 0 || value > 23) return "—";
  const date = new Date();
  date.setHours(value, 0, 0, 0);
  return format(date, "h a");
};

const formatStreak = (value?: unknown) => {
  if (typeof value !== "number" || value < 0) return "—";
  const safe = Math.floor(value);
  return `${safe.toLocaleString()} day${safe === 1 ? "" : "s"}`;
};

const formatCount = (value?: unknown) => {
  if (typeof value !== "number" || Number.isNaN(value)) return "0";
  return Math.max(0, Math.floor(value)).toLocaleString();
};

export type FormattedMetricValue = {
  primary: string;
  secondary?: string;
  progress?: number | null;
};

const formatLevel = (raw?: unknown): FormattedMetricValue => {
  if (!raw || typeof raw !== "object") {
    return { primary: "1", progress: 0 };
  }
  const value = (raw as { level?: number }).level ?? 1;
  const progress = (raw as { progress?: number }).progress ?? 0;
  const remaining = (raw as { remainingHours?: number }).remainingHours ?? 0;
  let secondary = "Level complete";
  if (remaining > 0) {
    const hours = Math.floor(remaining);
    const minutes = Math.round((remaining - hours) * 60);
    if (hours > 0 && minutes > 0) {
      secondary = `${hours}h ${minutes}m to level up`;
    } else if (hours > 0) {
      secondary = `${hours}h to level up`;
    } else if (minutes > 0) {
      secondary = `${minutes}m to level up`;
    } else {
      secondary = "Almost there";
    }
  }
  return {
    primary: `${Math.max(1, Math.floor(value))}`,
    secondary,
    progress: Math.min(Math.max(progress, 0), 1),
  };
};

export const formatMetricValue = (
  key: DashboardMetricKey,
  rawValue: unknown,
): FormattedMetricValue => {
  const definition = METRICS[key];
  if (!definition) {
    return { primary: "—" };
  }
  switch (definition.format) {
    case "duration":
      return { primary: formatDuration(rawValue) };
    case "percentage":
      return { primary: formatPercentage(rawValue) };
    case "count":
      return { primary: formatCount(rawValue) };
    case "streak":
      return { primary: formatStreak(rawValue) };
    case "weekday":
      return { primary: formatWeekday(rawValue) };
    case "time":
      return { primary: formatHour(rawValue) };
    case "topic":
    case "text":
      return {
        primary:
          typeof rawValue === "string" && rawValue.trim().length > 0 ? rawValue : "—",
      };
    case "level":
      return formatLevel(rawValue);
    default:
      return {
        primary:
          typeof rawValue === "string" && rawValue.trim().length > 0 ? rawValue : "—",
      };
  }
};
