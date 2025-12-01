"use client";

import type { CalendarSummaryScope, DayDetails } from "../CalendarSummaryPanel";
import type {
  DashboardMetricSlotId,
  MetricSlotConfig,
} from "@/components/customization/dashboard/dashboardConfig";
import type { DashboardMetricKey, DashboardMetricValues } from "@/components/dashboard/metrics/catalog";

export interface StudyDayDatum {
  date: string;
  total_seconds: number;
}

export interface StudyCalendarProps {
  dailyStudyData: StudyDayDatum[];
  currentDate: Date;
  setCurrentDate: React.Dispatch<React.SetStateAction<Date>>;
  summarySlots: MetricSlotConfig[];
  metricValues: DashboardMetricValues;
  onSummarySlotSelect: (slotId: DashboardMetricSlotId) => void;
  onSummarySlotReorder: (activeId: DashboardMetricSlotId, overId: DashboardMetricSlotId) => void;
  selectedSlotId: DashboardMetricSlotId | null;
  isEditing: boolean;
  initialViewPreference?: CalendarSummaryScope | null;
  summaryMetricLoading?: Partial<Record<DashboardMetricKey, boolean>>;
}

export interface DayAggregate {
  activeSeconds: number;
  totalSeconds: number;
  sessionCount: number;
  topics: Map<string, number>;
}

export interface StudySessionRecord {
  id: string;
  total_seconds: number | null;
  break_time: number | null;
  paused_seconds: number | null;
  start_time: string;
  topic_name?: string | null;
}

export interface MonthOverviewSummary {
  key: string;
  label: string;
  date: Date;
  totalSeconds: number;
  topTopic: string | null;
  topTopicsDetailed: Array<{ name: string; seconds: number }>;
  sparkline: number[];
  studyDays: number;
  daysInMonth: number;
  sessionCount: number;
}

export interface WeekSparklinePoint {
  key: string;
  start: Date;
  seconds: number;
}

export interface YearOverview {
  months: MonthOverviewSummary[];
  weekSparkline: WeekSparklinePoint[];
  topTopics: Array<{ name: string; seconds: number }>;
  totalSeconds: number;
  totalSessions: number;
  studyDaysCount: number;
  totalDays: number;
  bestStreak: { length: number; start: Date; end: Date } | null;
  bestDay: { date: Date; seconds: number; topic: string | null } | null;
  mostProductiveMonth: MonthOverviewSummary | null;
  mostConsistentMonth: MonthOverviewSummary | null;
}

export interface HighlightItem {
  label: string;
  value: string;
}

export interface MiniCalendarCell {
  key: string;
  date: Date | null;
  label: string;
  seconds: number;
  sessionCount: number;
  isPlaceholder: boolean;
}

export type DayDetailsMap = Record<string, DayDetails>;
