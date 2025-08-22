"use client";
import React, { useEffect, useState } from "react";
import { fetchStudyStats } from "@/lib/utils/fetching";
import InfoTooltip from "../InfoTooltip";

const dayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const ProductivityInsights = ({ userId, currentDate }) => {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!userId) return;
    const load = async () => {
      const data = await fetchStudyStats(userId, currentDate);
      setStats(data);
    };
    load();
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

  const formatHM = (h) => {
    const hours = Math.floor(h);
    const m = Math.round((h - hours) * 60);
    return `${hours}h ${m}m`;
  };

  const avgDaily = stats.avgDailyHours ?? 0;

  return (
    <div className="p-4 mt-4 rounded-lg border border-theme bg-black text-white mb-8">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="flex-1 text-center">
          <p className="text-sm text-gray-400 flex items-center justify-center gap-1">
            Most Productive Day
            <InfoTooltip>
              The day of the week with the highest total focus time. Use it to plan important sessions.
            </InfoTooltip>
          </p>
          <p className="text-md font-semibold">{mostProductiveDay}</p>
        </div>
        <div className="flex-1 text-center">
          <p className="text-sm text-gray-400 flex items-center justify-center gap-1">
            Peak Study Hour
            <InfoTooltip>
              Hour when you usually study the most. Schedule demanding tasks around this time.
            </InfoTooltip>
          </p>
          <p className="text-md font-semibold">{peakHour}</p>
        </div>
        <div className="flex-1 text-center">
          <p className="text-sm text-gray-400 flex items-center justify-center gap-1">
            Avg Daily Study Time
            <InfoTooltip>
              Average amount of time you study per day across all tracked sessions. Use it to understand your typical daily commitment.
            </InfoTooltip>
          </p>
          <p className="text-md font-semibold">{formatHM(avgDaily)}</p>
        </div>
      </div>
    </div>
  );
};

export default ProductivityInsights;