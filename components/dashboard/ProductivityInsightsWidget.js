"use client";
import React, { useEffect, useState } from "react";
import { fetchStudyStats } from "@/lib/utils/fetching";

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

  const consistency = stats.weekGoal
    ? `${stats.weekFocusedDays}/${stats.weekGoal}`
    : stats.weekFocusedDays;

  return (
    <div className="p-4 mt-4 rounded-lg border border-theme bg-black text-white mb-8">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="flex-1 text-center">
          <p className="text-sm text-gray-400">Most Productive Day</p>
          <p className="text-md font-semibold">{mostProductiveDay}</p>
        </div>
        <div className="flex-1 text-center">
          <p className="text-sm text-gray-400">Peak Study Hour</p>
          <p className="text-md font-semibold">{peakHour}</p>
        </div>
        <div className="flex-1 text-center">
          <p className="text-sm text-gray-400">Weekly Consistency</p>
          <p className="text-md font-semibold">{consistency}</p>
        </div>
      </div>
    </div>
  );
};

export default ProductivityInsights;