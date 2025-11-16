"use client";

import { format } from "date-fns";

export const DASHBOARD_METRIC_SLOT_TYPES = {
  HERO_STRIP: "HERO_STRIP",
  CALENDAR_SUMMARY: "CALENDAR_SUMMARY",
} as const;

export type DashboardMetricSlotType =
  (typeof DASHBOARD_METRIC_SLOT_TYPES)[keyof typeof DASHBOARD_METRIC_SLOT_TYPES];

export const DASHBOARD_METRIC_KEYS = {
  STREAK_DAYS: "STREAK_DAYS",
  TODAY_TIME: "TODAY_TIME",
  TOTAL_SESSIONS: "TOTAL_SESSIONS",
  COMMUNITY_HOURS: "COMMUNITY_HOURS",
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
  | "text";

export interface MetricDefinition {
  key: DashboardMetricKey;
  label: string;
  description: string;
  group: DashboardMetricGroup;
  format: DashboardMetricFormat;
  allowedSlots: DashboardMetricSlotType[];
}

export type DashboardMetricValues = Partial<Record<DashboardMetricKey, unknown>>;

const heroOnly = [DASHBOARD_METRIC_SLOT_TYPES.HERO_STRIP] as const;
const calendarOnly = [DASHBOARD_METRIC_SLOT_TYPES.CALENDAR_SUMMARY] as const;
const shared = [
  DASHBOARD_METRIC_SLOT_TYPES.HERO_STRIP,
  DASHBOARD_METRIC_SLOT_TYPES.CALENDAR_SUMMARY,
] as const;

export const METRICS: Record<DashboardMetricKey, MetricDefinition> = {
  [DASHBOARD_METRIC_KEYS.STREAK_DAYS]: {
    key: DASHBOARD_METRIC_KEYS.STREAK_DAYS,
    label: "Current streak",
    description: "Consecutive study days logged.",
    group: "Daily",
    format: "streak",
    allowedSlots: heroOnly,
  },
  [DASHBOARD_METRIC_KEYS.TODAY_TIME]: {
    key: DASHBOARD_METRIC_KEYS.TODAY_TIME,
    label: "Today",
    description: "Active focus time recorded today.",
    group: "Daily",
    format: "duration",
    allowedSlots: heroOnly,
  },
  [DASHBOARD_METRIC_KEYS.TOTAL_SESSIONS]: {
    key: DASHBOARD_METRIC_KEYS.TOTAL_SESSIONS,
    label: "All sessions",
    description: "Lifetime number of sessions.",
    group: "Lifetime",
    format: "count",
    allowedSlots: heroOnly,
  },
  [DASHBOARD_METRIC_KEYS.COMMUNITY_HOURS]: {
    key: DASHBOARD_METRIC_KEYS.COMMUNITY_HOURS,
    label: "Community",
    description: "Live community focus total.",
    group: "Daily",
    format: "duration",
    allowedSlots: heroOnly,
  },
  [DASHBOARD_METRIC_KEYS.WEEK_TOTAL_TIME]: {
    key: DASHBOARD_METRIC_KEYS.WEEK_TOTAL_TIME,
    label: "Last 7 days",
    description: "Focus time recorded over the last week.",
    group: "Weekly",
    format: "duration",
    allowedSlots: heroOnly,
  },
  [DASHBOARD_METRIC_KEYS.BEST_STREAK]: {
    key: DASHBOARD_METRIC_KEYS.BEST_STREAK,
    label: "Best streak",
    description: "Longest run ever achieved.",
    group: "Lifetime",
    format: "streak",
    allowedSlots: heroOnly,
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

export const formatMetricValue = (
  key: DashboardMetricKey,
  rawValue: unknown,
): string => {
  const definition = METRICS[key];
  if (!definition) return "—";
  switch (definition.format) {
    case "duration":
      return formatDuration(rawValue);
    case "percentage":
      return formatPercentage(rawValue);
    case "count":
      return formatCount(rawValue);
    case "streak":
      return formatStreak(rawValue);
    case "weekday":
      return formatWeekday(rawValue);
    case "time":
      return formatHour(rawValue);
    case "topic":
    case "text":
      return typeof rawValue === "string" && rawValue.trim().length > 0 ? rawValue : "—";
    default:
      return typeof rawValue === "string" && rawValue.trim().length > 0 ? rawValue : "—";
  }
};
