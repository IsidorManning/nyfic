"use client";

import React, { useMemo } from "react";
import { alpha } from "@mui/material/styles";
import { format as formatDate, getDay, getDaysInMonth, startOfMonth } from "date-fns";
import CustomTooltip from "@/components/CustomTooltip";
import NewPing from "@/components/NewPing";
import { CustomBox, CustomStack, CustomTypography } from "@/components/ui";
import { formatHoursMinutes } from "@/lib/utils/time";
import type { DayDetails } from "../CalendarSummaryPanel";
import { dayLabels } from "./constants";

interface MonthViewProps {
  currentDate: Date;
  dataMap: Record<string, number>;
  toDateKey: (date: Date) => string;
  dayDetailsMap: Record<string, DayDetails>;
  selectedDayKey: string | null;
  onSelectDay: (dayKey: string) => void;
}

interface MonthCell {
  key: string;
  label: string;
  seconds: number;
  isToday: boolean;
  date: Date | null;
  isPlaceholder: boolean;
}

const MonthView: React.FC<MonthViewProps> = ({
  currentDate,
  dataMap,
  toDateKey,
  dayDetailsMap,
  selectedDayKey,
  onSelectDay,
}) => {
  const monthCells = useMemo(() => {
    const firstDay = getDay(startOfMonth(currentDate));
    const daysInMonth = getDaysInMonth(currentDate);
    const todayKey = toDateKey(new Date());
    let maxSeconds = 0;

    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = toDateKey(new Date(currentDate.getFullYear(), currentDate.getMonth(), day));
      maxSeconds = Math.max(maxSeconds, dataMap[key] || 0);
    }

    const totalCells = 42;
    const cells: MonthCell[] = [];

    for (let index = 0; index < totalCells; index += 1) {
      const dayNumber = index - firstDay + 1;
      if (dayNumber < 1 || dayNumber > daysInMonth) {
        cells.push({
          key: `placeholder-${index}`,
          label: "",
          seconds: 0,
          isToday: false,
          date: null,
          isPlaceholder: true,
        });
        continue;
      }

      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), dayNumber);
      const key = toDateKey(date);
      const seconds = dataMap[key] || 0;

      cells.push({
        key,
        label: dayNumber.toString(),
        seconds,
        isToday: key === todayKey,
        date,
        isPlaceholder: false,
      });
    }

    return { cells, maxSeconds };
  }, [currentDate, dataMap, toDateKey]);

  if (!monthCells) return null;
  const { cells, maxSeconds } = monthCells;

  return (
    <CustomStack spacing={1}>
      <CustomBox
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
          gap: 0.5,
        }}
      >
        {dayLabels.map((label) => (
          <CustomTypography key={label} variant="caption" sx={{ textAlign: "center", color: "text.secondary" }}>
            {label}
          </CustomTypography>
        ))}
      </CustomBox>

      <CustomBox
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
          gap: "6px",
        }}
      >
        {cells.map((cell) => {
          if (cell.isPlaceholder) {
            return (
              <CustomBox
                key={cell.key}
                sx={{
                  minHeight: 48,
                  borderRadius: (theme) => theme.shape.borderRadius * 2,
                  border: "1px dashed rgba(255,255,255,0.08)",
                }}
              />
            );
          }

          const details = dayDetailsMap[cell.key];
          const tooltipContent = details ? (
            <div className="space-y-1">
              <p className="text-xs font-semibold">{formatDate(details.date, "EEE, MMM d")}</p>
              <p className="text-xs text-white/70">
                {formatHoursMinutes(details.totalSeconds / 3_600)} • {details.sessionCount} sessions
              </p>
              {details.topTopics.length ? (
                <p className="text-xs text-white/60">Top: {details.topTopics.join(", ")}</p>
              ) : null}
              {typeof details.focusQuality === "number" ? (
                <p className="text-xs text-white/60">Focus: {Math.round(details.focusQuality * 100)}%</p>
              ) : null}
            </div>
          ) : (
            <span className="text-xs">No study</span>
          );

          const intensity = maxSeconds ? 0.2 + 0.6 * (cell.seconds / maxSeconds) : 0.2;

          return (
            <CustomTooltip key={cell.key} content={tooltipContent}>
              <CustomBox
                bordered
                onClick={() => onSelectDay(cell.key)}
                sx={(theme) => ({
                  position: "relative",
                  minHeight: 48,
                  borderRadius: theme.shape.borderRadius * 2,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 0.5,
                  backgroundColor: cell.seconds
                    ? alpha(theme.palette.primary.main, intensity)
                    : alpha(theme.palette.common.white, 0.04),
                  color: "text.primary",
                  cursor: "pointer",
                  borderWidth: selectedDayKey === cell.key ? 2 : 1,
                  borderColor:
                    selectedDayKey === cell.key
                      ? theme.palette.primary.main
                      : "rgba(255,255,255,0.08)",
                })}
              >
                {cell.isToday ? (
                  <span style={{ position: "absolute", top: 6, right: 6 }}>
                    <NewPing />
                  </span>
                ) : null}
                <CustomTypography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  {cell.label}
                </CustomTypography>
                <CustomTypography variant="caption" color="text.secondary">
                  {cell.seconds ? formatHoursMinutes(cell.seconds / 3_600) : "-"}
                </CustomTypography>
              </CustomBox>
            </CustomTooltip>
          );
        })}
      </CustomBox>
    </CustomStack>
  );
};

export default MonthView;
