"use client";

import React from "react";
import { format as formatDate } from "date-fns";
import { CustomStack, CustomTypography } from "@/components/ui";
import { formatHoursMinutes } from "@/lib/utils/time";
import { HighlightItem, MonthOverviewSummary, YearOverview } from "./types";
import { formatHoursCompact } from "./utils";
import YearMonthGrid from "./YearMonthGrid";
import YearInsightsPanel from "./YearInsightsPanel";
import YearSparklineCard from "./YearSparklineCard";
import YearHeatmap from "./YearHeatmap";

interface YearViewProps {
  currentDate: Date;
  yearOverview: YearOverview | null;
  yearLoading: boolean;
  dataMap: Record<string, number>;
  timezone: string;
  enableHoverPreviews: boolean;
  activeMonth: MonthOverviewSummary | null;
  onMonthClick: (month: MonthOverviewSummary) => void;
  formatDateString: (date: Date, fmt: string) => string;
}

const YearView: React.FC<YearViewProps> = ({
  currentDate,
  yearOverview,
  yearLoading,
  dataMap,
  timezone,
  enableHoverPreviews,
  activeMonth,
  onMonthClick,
  formatDateString,
}) => {
  if (!yearOverview) {
    return (
      <div className="rounded-2xl border border-white/10 p-6 text-sm text-white/70">
        {yearLoading ? "Crunching yearly insights..." : "Log a bit more study time to unlock the yearly overview."}
      </div>
    );
  }

  const summaryLine = `You studied ${formatHoursCompact(yearOverview.totalSeconds)} across ${yearOverview.studyDaysCount} day${
    yearOverview.studyDaysCount === 1 ? "" : "s"
  } in ${formatDateString(currentDate, "yyyy")}. Most active month: ${yearOverview.mostProductiveMonth?.label ?? "—"}.`;

  const weeksCount = Math.max(1, Math.round(yearOverview.totalDays / 7));
  const averageWeeklySeconds = yearOverview.totalSeconds / weeksCount;

  const stats = [
    {
      id: "total-hours",
      label: "Total hours",
      value: formatHoursMinutes(yearOverview.totalSeconds / 3_600),
    },
    {
      id: "avg-weekly",
      label: "Avg hours / week",
      value: averageWeeklySeconds ? formatHoursMinutes(averageWeeklySeconds / 3_600) : "0m",
    },
    {
      id: "study-days",
      label: "Study days",
      value: `${yearOverview.studyDaysCount}/${yearOverview.totalDays}`,
    },
    {
      id: "total-sessions",
      label: "Total sessions",
      value: yearOverview.totalSessions || "—",
    },
    {
      id: "best-streak",
      label: "Best streak",
      value: yearOverview.bestStreak ? `${yearOverview.bestStreak.length} days` : "—",
    },
    {
      id: "consistent-month",
      label: "Most consistent month",
      value: yearOverview.mostConsistentMonth
        ? `${yearOverview.mostConsistentMonth.label} • ${yearOverview.mostConsistentMonth.studyDays}/${yearOverview.mostConsistentMonth.daysInMonth} days`
        : "—",
    },
    {
      id: "productive-month",
      label: "Most productive month",
      value: yearOverview.mostProductiveMonth
        ? `${yearOverview.mostProductiveMonth.label} • ${formatHoursCompact(yearOverview.mostProductiveMonth.totalSeconds)}`
        : "—",
    },
  ];

  const highlights: HighlightItem[] = [];
  if (yearOverview.bestDay) {
    highlights.push({
      label: "Best study day",
      value: `${formatDate(yearOverview.bestDay.date, "MMM d")} • ${formatHoursMinutes(
        yearOverview.bestDay.seconds / 3_600,
      )}${yearOverview.bestDay.topic ? ` on ${yearOverview.bestDay.topic}` : ""}`,
    });
  }
  if (yearOverview.bestStreak) {
    highlights.push({
      label: "Longest streak",
      value: `${yearOverview.bestStreak.length} days (${formatDate(yearOverview.bestStreak.start, "MMM d")} – ${formatDate(
        yearOverview.bestStreak.end,
        "MMM d",
      )})`,
    });
  }
  if (yearOverview.topTopics[0]) {
    highlights.push({
      label: "Most focused topic",
      value: `${yearOverview.topTopics[0].name} • ${formatHoursCompact(yearOverview.topTopics[0].seconds)}`,
    });
  }

  const maxMonthSeconds = Math.max(...yearOverview.months.map((month) => month.totalSeconds), 0);

  return (
    <CustomStack spacing={3}>
      <CustomStack direction={{ xs: "column", xl: "row" }} spacing={{ xs: 3, xl: 4 }} alignItems="stretch">
        <div style={{ flex: 0.7, width: "100%" }}>
          <YearMonthGrid
            months={yearOverview.months}
            maxSeconds={maxMonthSeconds}
            onSelectMonth={onMonthClick}
            activeMonthKey={activeMonth?.key ?? null}
            enableHoverPreviews={enableHoverPreviews}
          />
        </div>
        <div style={{ flex: 0.3, width: "100%" }}>
          <YearInsightsPanel summaryLine={summaryLine} stats={stats} topTopics={yearOverview.topTopics} highlights={highlights} />
        </div>
      </CustomStack>
      <YearSparklineCard data={yearOverview.weekSparkline} />
      <YearHeatmap currentDate={currentDate} dataMap={dataMap} timezone={timezone} />
    </CustomStack>
  );
};

export default YearView;
