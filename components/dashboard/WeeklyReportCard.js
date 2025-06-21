"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { fetchWeeklySummary } from "@/lib/utils/analyticsUtils";
import ResponsiveText from "@/components/ResponsiveText";
import { IconArrowRight } from "@tabler/icons-react";

const WeeklyReportCard = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      const data = await fetchWeeklySummary(user.id);
      setSummary(data);
    };
    load();
  }, [user]);

  if (!summary) {
    return (
      <div className="h-full p-6 rounded-lg border border-theme bg-black text-white flex items-center justify-center">
        Loading...
      </div>
    );
  }

  const { totalHours, mostStudiedTopic, focusAvg } = summary;

  return (
    <Link href="/weeklyreport" className="group block py-8">
      <div className="h-full relative p-6 rounded-lg border border-theme bg-black hover:bg-black transition-all duration-300 transform hover:scale-[1.02]">
        <ResponsiveText variant="h5" className="text-white mb-4 group-hover:text-pink">
          Weekly Report
        </ResponsiveText>
        <div className="text-white space-y-1 text-sm">
          <p>Total Hours: <span className="text-pink">{totalHours.toFixed(1)}</span></p>
          <p>Top Topic: <span className="text-pink">{mostStudiedTopic || 'N/A'}</span></p>
          <p>Focus Avg: <span className="text-pink">{(focusAvg * 100).toFixed(0)}%</span></p>
        </div>

        <div className="absolute right-10 bottom-5 flex">
          <h1 className="mr-[4px]">
            Click to see your full weekly report
          </h1>
          <IconArrowRight/>
        </div>
      </div>
    </Link>
  );
};

export default WeeklyReportCard;