"use client";

import React from "react";
import { alpha } from "@mui/material/styles";
import CustomTooltip from "@/components/CustomTooltip";
import { CustomBox, CustomTypography } from "@/components/ui";
import { MonthOverviewSummary } from "./types";
import MiniSparkline from "./MiniSparkline";
import { formatHoursCompact } from "./utils";

interface YearMonthGridProps {
  months: MonthOverviewSummary[];
  maxSeconds: number;
  onSelectMonth: (summary: MonthOverviewSummary) => void;
  activeMonthKey: string | null;
  enableHoverPreviews: boolean;
}

const MonthPreviewContent: React.FC<{ summary: MonthOverviewSummary }> = ({ summary }) => {
  const topTopic = summary.topTopicsDetailed[0];
  return (
    <div className="space-y-1">
      <p className="text-sm font-semibold text-white">{summary.label}</p>
      <p className="text-xs text-white/70">
        {formatHoursCompact(summary.totalSeconds)} • {summary.studyDays}/{summary.daysInMonth} days
      </p>
      <p className="text-xs text-white/60">
        Top topic: {topTopic ? `${topTopic.name} • ${formatHoursCompact(topTopic.seconds)}` : "—"}
      </p>
    </div>
  );
};

const YearMonthGrid: React.FC<YearMonthGridProps> = ({
  months,
  maxSeconds,
  onSelectMonth,
  activeMonthKey,
  enableHoverPreviews,
}) => (
  <CustomBox bordered sx={{ p: { xs: 2, md: 3 }, height: "100%" }}>
    <div className="mb-4">
      <CustomTypography variant="subtitle2" color="text.secondary" sx={{ textTransform: "uppercase", fontSize: "0.75rem", letterSpacing: 1 }}>
        Year at a glance
      </CustomTypography>
      <CustomTypography variant="h6" sx={{ fontWeight: 600 }}>
        Monthly performance grid
      </CustomTypography>
    </div>
    <CustomBox
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "repeat(auto-fit, minmax(200px, 1fr))",
          sm: "repeat(auto-fit, minmax(210px, 1fr))",
          lg: "repeat(auto-fit, minmax(220px, 1fr))",
        },
        gap: { xs: 2, md: 2.5 },
      }}
    >
      {months.map((month, index) => {
        const tile = (
          <MonthTile
            summary={month}
            maxSeconds={maxSeconds}
            onSelect={onSelectMonth}
            index={index}
            isActive={activeMonthKey === month.key}
          />
        );
        return enableHoverPreviews ? (
          <CustomTooltip
            key={month.key}
            content={<MonthPreviewContent summary={month} />}
            placement="top"
            disableHoverListener={!enableHoverPreviews}
            disableTouchListener={!enableHoverPreviews}
          >
            {tile}
          </CustomTooltip>
        ) : (
          <React.Fragment key={month.key}>{tile}</React.Fragment>
        );
      })}
    </CustomBox>
  </CustomBox>
);

interface MonthTileProps {
  summary: MonthOverviewSummary;
  maxSeconds: number;
  onSelect: (summary: MonthOverviewSummary) => void;
  index: number;
  isActive: boolean;
}

const MonthTile: React.FC<MonthTileProps> = ({ summary, maxSeconds, onSelect, index, isActive }) => {
  const intensity = maxSeconds ? summary.totalSeconds / maxSeconds : 0;
  const sparklineValues = summary.sparkline.map((value) => value / 3_600);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(summary);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(summary)}
      onKeyDown={handleKeyDown}
      aria-label={`Preview ${summary.label}`}
      className="outline-none"
    >
      <CustomBox
        bordered
        sx={(theme) => ({
          borderRadius: (theme.shape.borderRadius as number) * 0.2,
          minHeight: 170,
          cursor: "pointer",
          p: 2.5,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: summary.totalSeconds
            ? alpha(theme.palette.primary.main, 0.12 + 0.4 * intensity)
            : "rgba(255,255,255,0.02)",
          borderColor: isActive
            ? theme.palette.primary.main
            : alpha(theme.palette.primary.main, 0.25 + 0.4 * intensity),
          transform: "translateZ(0)",
          transition: "transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease",
          boxShadow: isActive ? `0 0 0 1px ${alpha(theme.palette.primary.main, 0.35)}` : "none",
          "&:hover": {
            transform: "scale(1.02)",
            boxShadow: "0 18px 35px rgba(0,0,0,0.4)",
          },
          "&:focus-visible": {
            outline: "none",
            boxShadow: `0 0 0 2px ${alpha(theme.palette.primary.main, 0.45)}`,
          },
        })}
      >
        <div
          className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5"
          style={{ minHeight: 32 }}
        >
          <CustomTypography
            variant="caption"
            sx={{ letterSpacing: 0.5, color: "text.secondary", textTransform: "uppercase" }}
          >
            {summary.label}
          </CustomTypography>
          <CustomTypography
            variant="caption"
            color="text.secondary"
            sx={{ fontSize: "0.7rem", lineHeight: 1.4 }}
          >
            {summary.studyDays}/{summary.daysInMonth} days studied
          </CustomTypography>
        </div>
        <div>
          <CustomTypography variant="h5" sx={{ fontWeight: 700, lineHeight: 1.2, fontSize: "1.45rem" }}>
            {formatHoursCompact(summary.totalSeconds)}
          </CustomTypography>
        </div>
        <MiniSparkline values={sparklineValues} height={34} />
        <CustomTypography variant="caption" color="text.secondary">
          Top: {summary.topTopic ?? "—"}
        </CustomTypography>
      </CustomBox>
    </div>
  );
};

export default YearMonthGrid;
