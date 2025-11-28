"use client";

import React from "react";
import { format } from "date-fns";
import { CustomStack, CustomTypography } from "@/components/ui";
import MetricSlotList from "@/components/dashboard/metrics/MetricSlotList";
import type {
  DashboardMetricSlotId,
  MetricSlotConfig,
} from "@/components/customization/dashboard/dashboardConfig";
import type { DashboardMetricKey, DashboardMetricValues } from "./metrics/catalog";

export type CalendarSummaryScope = "month" | "year";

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
  slots: MetricSlotConfig[];
  metricValues: DashboardMetricValues;
  metricLoading?: Partial<Record<DashboardMetricKey, boolean>>;
  isEditing: boolean;
  selectedSlotId: DashboardMetricSlotId | null;
  onSelectSlot: (slotId: DashboardMetricSlotId) => void;
  onReorderSlot: (activeId: DashboardMetricSlotId, overId: DashboardMetricSlotId) => void;
  selectedDayDetails?: DayDetails | undefined;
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
  slots,
  metricValues,
  metricLoading = {},
  isEditing,
  selectedSlotId,
  onSelectSlot,
  onReorderSlot,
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

    <MetricSlotList
      slots={slots}
      metricValues={metricValues}
      metricLoading={loading ? metricLoading : {}}
      isEditing={isEditing}
      selectedSlotId={selectedSlotId}
      onSelectSlot={onSelectSlot}
      onReorder={onReorderSlot}
      variant="summary"
      orientation="vertical"
    />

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
