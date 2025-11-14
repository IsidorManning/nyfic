"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { alpha, useTheme } from "@mui/material/styles";
import { format as formatDate, getDay, getDaysInMonth, startOfMonth } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import CustomTooltip from "@/components/CustomTooltip";
import { CustomBox, CustomStack, CustomTypography } from "@/components/ui";
import { formatHoursMinutes } from "@/lib/utils/time";

interface YearHeatmapProps {
  currentDate: Date;
  dataMap: Record<string, number>;
  timezone: string;
}

const YearHeatmap: React.FC<YearHeatmapProps> = ({ currentDate, dataMap, timezone }) => {
  const theme = useTheme()

  const months = useMemo(() => {
    const year = currentDate.getFullYear();
    return Array.from({ length: 12 }).map((_, monthIndex) => {
      const monthDate = new Date(year, monthIndex, 1);
      const daysInMonth = getDaysInMonth(monthDate);
      const firstDay = getDay(startOfMonth(monthDate));
      const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;
      const cells: Array<{ key: string; date: Date | null; seconds: number; isPlaceholder: boolean }> = [];

      for (let index = 0; index < totalCells; index += 1) {
        const dayNumber = index - firstDay + 1;
        if (dayNumber < 1 || dayNumber > daysInMonth) {
          cells.push({
            key: `placeholder-${monthIndex}-${index}`,
            date: null,
            seconds: 0,
            isPlaceholder: true,
          });
          continue;
        }
        const date = new Date(year, monthIndex, dayNumber);
        const key = formatInTimeZone(date, timezone, "yyyy-MM-dd");
        cells.push({
          key,
          date,
          seconds: dataMap[key] ?? 0,
          isPlaceholder: false,
        });
      }

      return {
        key: `${year}-${monthIndex + 1}`,
        label: formatDate(monthDate, "MMM"),
        cells,
      };
    });
  }, [currentDate, dataMap, timezone]);

  const maxSeconds = Math.max(0, ...months.flatMap((month) => month.cells.map((cell) => cell.seconds)));

  const todayKey = formatInTimeZone(new Date(), timezone, "yyyy-MM-dd");

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
      <CustomBox bordered sx={{ p: { xs: 2, md: 3 } }}>
        <CustomStack spacing={1.5}>
          <div>
            <CustomTypography
              variant="subtitle2"
              color="text.secondary"
              sx={{ textTransform: "uppercase", fontSize: "0.75rem", letterSpacing: 1 }}
            >
              Consistency heatmap
            </CustomTypography>
            <CustomTypography variant="body1" sx={{ fontWeight: 600 }}>
              Yearly activity density
            </CustomTypography>
          </div>
          <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
            {months.map((month) => (
              <div key={month.key} className="flex flex-col gap-1">
                <CustomTypography variant="caption" color="text.secondary">
                  {month.label}
                </CustomTypography>
                <div className="grid grid-cols-7 gap-1">
                  {month.cells.map((cell, index) => {
                    if (cell.isPlaceholder) {
                      return <span key={`${month.key}-placeholder-${index}`} className="h-4 rounded border border-white/5" />;
                    }
                    const intensity = maxSeconds ? cell.seconds / maxSeconds : 0;
                    const backgroundColor = cell.seconds
                      ? alpha(theme.palette.primary.main, 0.3 + 0.5 * intensity)
                      : "rgba(255,255,255,0.04)";
                    return (
                      <CustomTooltip
                        key={cell.key}
                        content={
                          <span className="text-xs">
                            {formatDate(cell.date!, "MMM d")}: {cell.seconds ? formatHoursMinutes(cell.seconds / 3_600) : "No study"}
                          </span>
                        }
                      >
                        <span
                          className="flex h-4 w-4 items-center justify-center rounded text-[10px]"
                          style={{
                            backgroundColor,
                            border: cell.key === todayKey ? "1px solid #fff" : "1px solid transparent",
                          }}
                        />
                      </CustomTooltip>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </CustomStack>
      </CustomBox>
    </motion.div>
  );
};

export default YearHeatmap;
