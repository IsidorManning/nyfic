"use client";

import React from "react";
import { format } from "date-fns";
import { CustomStack, CustomTypography } from "@/components/ui";
import KpiMiniCard, { type KpiMiniCardProps } from "./KpiMiniCard";

export type CalendarSummaryScope = "month" | "year";

export interface CalendarMetric extends KpiMiniCardProps {
  id: string;
}

export interface DayDetails {
  dateKey: string;
  date: Date;
  totalSeconds: number;
  sessionCount: number;
  topTopics: string[];
  focusQuality?: number | null;
}

export interface CalendarSummaryPanelProps {
  scope: CalendarSummaryScope;
  rangeStart: Date;
  rangeEnd: Date;
  metrics: CalendarMetric[];
  selectedDayDetails?: DayDetails | null;
  loading?: boolean;
}

const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const hours = Math.floor(mins / 60);
  const remainingMinutes = mins % 60;
  if (hours === 0) return `${remainingMinutes}m`;
  return `${hours}h ${remainingMinutes.toString().padStart(2, "0")}m`;
};

const CalendarSummaryPanel: React.FC<CalendarSummaryPanelProps> = ({
  scope,
  rangeStart,
  rangeEnd,
  metrics,
  selectedDayDetails,
  loading = false,
}) => (
  <CustomStack spacing={2.5} sx={{ height: "100%", flexGrow: 1 }}>
    <div>
      <CustomTypography variant="subtitle2" color="text.secondary" sx={{ textTransform: "uppercase" }}>
        {scope === "month" ? "This Month" : "This Year"}
      </CustomTypography>
      <CustomTypography variant="h6" sx={{ fontWeight: 600 }}>
        {format(rangeStart, scope === "month" ? "MMMM yyyy" : "yyyy")}
      </CustomTypography>
      <CustomTypography variant="body2" color="text.secondary">
        {format(rangeStart, "MMM d")} – {format(rangeEnd, "MMM d")}
      </CustomTypography>
    </div>

    <CustomStack spacing={1.5} sx={{ flexGrow: 1 }}>
      {metrics.map((metric) => (
        <KpiMiniCard key={metric.id} label={metric.label} value={loading ? "…" : metric.value} />
      ))}
    </CustomStack>

    {selectedDayDetails ? (
      <div>
        <CustomTypography variant="subtitle2" sx={{ textTransform: "uppercase", color: "text.secondary" }}>
          Selected Day
        </CustomTypography>
        <CustomStack spacing={0.5} sx={{ mt: 1 }}>
          <CustomTypography variant="body1" sx={{ fontWeight: 600 }}>
            {format(selectedDayDetails.date, "EEE, MMM d")}
          </CustomTypography>
          <CustomTypography variant="body2" color="text.secondary">
            {formatDuration(selectedDayDetails.totalSeconds)} • {selectedDayDetails.sessionCount} sessions
          </CustomTypography>
          {selectedDayDetails.topTopics.length > 0 ? (
            <CustomTypography variant="body2" color="text.secondary">
              Top topics: {selectedDayDetails.topTopics.join(", ")}
            </CustomTypography>
          ) : null}
          {typeof selectedDayDetails.focusQuality === "number" ? (
            <CustomTypography variant="body2" color="text.secondary">
              Focus quality: {Math.round(selectedDayDetails.focusQuality * 100)}%
            </CustomTypography>
          ) : null}
        </CustomStack>
      </div>
    ) : null}
  </CustomStack>
);

export default CalendarSummaryPanel;
