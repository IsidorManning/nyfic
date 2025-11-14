"use client";
import React, { useEffect, useState } from "react";
import { fetchStudyStats } from "@/lib/utils/fetching/analyticsFetchers";
import CustomTooltip from "../CustomTooltip";
import { formatHoursMinutes } from "@/lib/utils/time";
import { CustomBox, CustomStack, CustomTypography } from "@/components/ui";

const dayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/**
 * @typedef {Object} ProductivityDemoStats
 * @property {number[]} weekdayTotals
 * @property {number[]} hourlyTotals
 * @property {number} avgSessionHours
 */

/**
 * @typedef {Object} ProductivityInsightsProps
 * @property {string | null} [userId]
 * @property {Date | string | null} [currentDate]
 * @property {ProductivityDemoStats | null} [demoStats]
 */

/**
 * @param {ProductivityInsightsProps} props
 */
const ProductivityInsights = ({ userId = null, currentDate = null, demoStats = null }) => {
  const [stats, setStats] = useState(() => demoStats ?? null);

  useEffect(() => {
    if (!demoStats) return;
    setStats(demoStats);
  }, [demoStats]);

  useEffect(() => {
    if (!userId || !currentDate) return;
    let isMounted = true;
    const load = async () => {
      try {
        const data = await fetchStudyStats(userId, currentDate);
        if (!isMounted) return;
        setStats(data);
      } catch (error) {
        if (!isMounted) return;
        console.error("Failed to fetch productivity insights:", error);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [userId, currentDate]);

  if (!stats) return null;

  const mostProductiveIdx = stats.weekdayTotals?.length
    ? stats.weekdayTotals.indexOf(Math.max(...stats.weekdayTotals))
    : -1;

  const mostProductiveDay =
    mostProductiveIdx >= 0 ? dayNames[mostProductiveIdx] : "N/A";

  const peakHourIdx = stats.hourlyTotals?.length
    ? stats.hourlyTotals.indexOf(Math.max(...stats.hourlyTotals))
    : -1;
  const peakHour = peakHourIdx >= 0 ? `${peakHourIdx}:00` : "N/A";

  const avgSession = stats.avgSessionHours ?? 0;

  return (
    <CustomBox bordered sx={{ p: { xs: 3, md: 4 } }} className="mt-4 mb-8">
      <CustomStack
        direction={{ xs: "column", sm: "row" }}
        spacing={4}
        justifyContent="space-between"
        textAlign="center"
      >
        <div className="flex-1">
          <CustomStack direction="row" spacing={1} justifyContent="center" alignItems="center">
            <CustomTypography variant="caption" color="text.secondary">
              Most Productive Day
            </CustomTypography>
            <CustomTooltip content='The day of the week with the highest total focus time. Use it to plan important sessions.' icon />
          </CustomStack>
          <CustomTypography variant="h6">{mostProductiveDay}</CustomTypography>
        </div>
        <div className="flex-1">
          <CustomStack direction="row" spacing={1} justifyContent="center" alignItems="center">
            <CustomTypography variant="caption" color="text.secondary">
              Peak Study Hour
            </CustomTypography>
            <CustomTooltip content='Hour when you usually study the most. Schedule demanding tasks around this time.' icon />
          </CustomStack>
          <CustomTypography variant="h6">{peakHour}</CustomTypography>
        </div>
        <div className="flex-1">
          <CustomStack direction="row" spacing={1} justifyContent="center" alignItems="center">
            <CustomTypography variant="caption" color="text.secondary">
              Avg Study Time Per Session
            </CustomTypography>
            <CustomTooltip content="Average length of your study sessions. Helps gauge your typical focus" icon />
          </CustomStack>
          <CustomTypography variant="h6">{formatHoursMinutes(avgSession)}</CustomTypography>
        </div>
      </CustomStack>
    </CustomBox>
  );
};

export default ProductivityInsights;
