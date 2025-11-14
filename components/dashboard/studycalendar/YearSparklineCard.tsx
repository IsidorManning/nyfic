"use client";

import React from "react";
import { motion } from "framer-motion";
import { addDays, format as formatDate } from "date-fns";
import { CustomBox, CustomStack, CustomTypography } from "@/components/ui";
import MiniSparkline from "./MiniSparkline";
import { WeekSparklinePoint } from "./types";
import { formatHoursCompact } from "./utils";

interface YearSparklineCardProps {
  data: WeekSparklinePoint[];
}

const YearSparklineCard: React.FC<YearSparklineCardProps> = ({ data }) => {
  const values = data.map((point) => point.seconds / 3_600);
  const peakIndex = values.length ? values.indexOf(Math.max(...values)) : -1;
  const peakWeek = peakIndex >= 0 ? data[peakIndex] : null;

  const formatWeekRange = (week: WeekSparklinePoint | null) => {
    if (!week) return "—";
    const end = addDays(week.start, 6);
    return `${formatDate(week.start, "MMM d")} – ${formatDate(end, "MMM d")}`;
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
          <MiniSparkline
            values={values}
            height={90}
            strokeWidth={1}
            highlightIndex={peakIndex >= 0 ? peakIndex : null}
            highlightRadius={1.5}
          />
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
