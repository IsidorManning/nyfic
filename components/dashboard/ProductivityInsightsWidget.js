"use client";
import React, { useEffect, useState } from "react";
import { fetchStudyStats } from "@/lib/utils/fetching/analyticsFetchers";
import CustomTooltip from "../CustomTooltip";
import { formatHoursMinutes } from "@/lib/utils/time";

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
    <div className="p-4 mt-4 rounded-lg border border-theme bg-black text-white mb-8">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="flex-1 text-center">
          <p className="text-sm text-gray-400 flex items-center justify-center gap-1">
            Most Productive Day
            <CustomTooltip content='The day of the week with the highest total focus time. Use it to plan important sessions.' icon />
          </p>
          <p className="text-md font-semibold">{mostProductiveDay}</p>
        </div>
        <div className="flex-1 text-center">
          <p className="text-sm text-gray-400 flex items-center justify-center gap-1">
            Peak Study Hour
            <CustomTooltip content='Hour when you usually study the most. Schedule demanding tasks around this time.' icon />

          </p>
          <p className="text-md font-semibold">{peakHour}</p>
        </div>
        <div className="flex-1 text-center">
          <p className="text-sm text-gray-400 flex items-center justify-center gap-1">
            Avg Study Time Per Session
            <CustomTooltip content="Average length of your study sessions. Helps gauge your typical focus" icon />
          </p>
          <p className="text-md font-semibold">{formatHoursMinutes(avgSession)}</p>
        </div>
      </div>
    </div>
  );
};

export default ProductivityInsights;
