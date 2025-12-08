"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { addDays, format as formatDate } from "date-fns";
import { useTheme } from "@mui/material/styles";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TooltipProps } from "recharts";
import { ChartTooltipSurface, CustomBox, CustomStack, CustomTypography } from "@/components/ui";
import { WeekSparklinePoint } from "./types";
import { formatHoursCompact } from "./utils";

interface YearSparklineCardProps {
  data: WeekSparklinePoint[];
}

type SparklineChartPoint = {
  weekIndex: number;
  hours: number;
  seconds: number;
  label: string;
  isPeak: boolean;
};

type SparklineTooltipProps = TooltipProps<any, any> & { accent: string };

const SparklineTooltip: React.FC<SparklineTooltipProps> = ({
  active,
  payload,
  accent,
}) => {
  if (!active || !payload?.length) return null;
  const datum = payload[0]?.payload as SparklineChartPoint | undefined;
  if (!datum) return null;

  return (
    <ChartTooltipSurface className="min-w-[160px]">
      <div className="text-[11px] text-white/60">{datum.label}</div>
      <div className="text-base font-semibold text-white">
        {formatHoursCompact(datum.seconds)}
      </div>
      {datum.isPeak ? (
        <div className="mt-1 text-[11px]" style={{ color: accent }}>
          Peak week
        </div>
      ) : null}
    </ChartTooltipSurface>
  );
};

const YearSparklineCard: React.FC<YearSparklineCardProps> = ({ data }) => {
  const theme = useTheme();

  const { chartData, peakWeek, peakHours } = useMemo(() => {
    let peakIndex = -1;
    let maxHours = 0;
    const mapped = data.map<SparklineChartPoint>((point, index) => {
      const hours = Math.max(0, Number(point.seconds ?? 0) / 3_600);
      if (hours > maxHours) {
        maxHours = hours;
        peakIndex = index;
      }
      const end = addDays(point.start, 6);
      return {
        weekIndex: index,
        hours,
        seconds: point.seconds,
        label: `${formatDate(point.start, "MMM d")} – ${formatDate(end, "MMM d")}`,
        isPeak: false,
      };
    });
    if (peakIndex >= 0 && mapped[peakIndex]) {
      mapped[peakIndex]!.isPeak = true;
    }
    return {
      chartData: mapped,
      peakWeek: peakIndex >= 0 ? data[peakIndex] : null,
      peakHours: maxHours,
    };
  }, [data]);

  const yDomainMax = peakHours > 0 ? peakHours * 1.2 : 1;

  const formatWeekRange = (week: WeekSparklinePoint | null) => {
    if (!week) return "—";
    const end = addDays(week.start, 6);
    return `${formatDate(week.start, "MMM d")} – ${formatDate(end, "MMM d")}`;
  };

  const renderPeakDot = (props: any) => {
    const { cx, cy, payload, index } = props;

    // If this isn't a peak or position is invalid, return an empty SVG group.
    const dotKey = payload?.weekIndex ?? index ?? `${cx}-${cy}`;

    if (payload?.isPeak !== true || cx == null || cy == null) {
      return <g key={`year-sparkline-peak-${dotKey}`} />;
    }

    const accent = theme.palette.primary.main;

    return (
      <g key={`year-sparkline-peak-${dotKey}`}>
        <line
          x1={cx}
          y1={cy - 18}
          x2={cx}
          y2={cy - 6}
          stroke={accent}
          strokeWidth={1}
          strokeLinecap="round"
        />
        <circle
          cx={cx}
          cy={cy}
          r={4}
          fill={accent}
          stroke="#0f0f0f"
          strokeWidth={1}
        />
      </g>
    );
  };


  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
      <CustomBox bordered sx={{ p: { xs: 2, md: 3 } }}>
        <CustomStack spacing={1.5}>
          <div>
            <CustomTypography
              variant="subtitle2"
              color="text.secondary"
              sx={{ textTransform: "uppercase", fontSize: "0.75rem", letterSpacing: 1 }}
            >
              Yearly sparkline
            </CustomTypography>
            <CustomTypography variant="body1" sx={{ fontWeight: 600 }}>
              Hours per week
            </CustomTypography>
          </div>
          <div style={{ width: "100%", height: 120 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, bottom: 0, left: 0, right: 0 }}>
                <XAxis dataKey="weekIndex" hide />
                <YAxis domain={[0, yDomainMax]} hide />
                <Tooltip
                  cursor={{ stroke: "rgba(255,255,255,0.2)" }}
                  content={(props) => <SparklineTooltip {...props} accent={theme.palette.primary.main} />}
                />
                <Line
                  type="monotone"
                  dataKey="hours"
                  stroke={theme.palette.primary.main}
                  strokeWidth={2.5}
                  dot={renderPeakDot}
                  activeDot={{ r: 3, strokeWidth: 0 }}
                  isAnimationActive
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <CustomTypography variant="caption" color="text.secondary">
            {peakWeek
              ? `Peak week: ${formatWeekRange(peakWeek)} • ${formatHoursCompact(peakWeek.seconds)}`
              : "No weekly activity yet."}
          </CustomTypography>
        </CustomStack>
      </CustomBox>
    </motion.div>
  );
};

export default YearSparklineCard;
