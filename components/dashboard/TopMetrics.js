"use client";
import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { fetchStudySessions, fetchStreakData } from "@/lib/utils/fetching";
import { IconAward, IconFlame, IconClock, IconTarget } from "@tabler/icons-react";
import MetricCard from "./MetricCard";

const TopMetrics = () => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState([]);

  useEffect(() => {
    const load = async () => {
      if (!user) return;

      // Fetch study sessions for total focus time and focus quality
      const sessions = await fetchStudySessions(user.id, {
        columns: "total_seconds, break_time, paused_seconds",
      });

      let totalSeconds = 0;
      let activeSeconds = 0;
      sessions.forEach((s) => {
        const total = s.total_seconds ?? 0;
        const breakSec = s.break_time ?? 0;
        const paused = s.paused_seconds ?? 0;
        totalSeconds += total;
        activeSeconds += Math.max(0, total - breakSec - paused);
      });

      const focusQuality = totalSeconds ? activeSeconds / totalSeconds : 0;

      // Calculate level from total hours (10h per level)
      const totalHours = totalSeconds / 3600;
      const level = Math.floor(totalHours / 10) + 1;
      const levelProgress = (totalHours % 10) / 10;

      // Fetch streak data
      const streakData = await fetchStreakData(user.id);
      const currentStreak = streakData?.currentStreak || 0;
      const longestStreak = streakData?.longestStreak || 1;
      const streakProgress = currentStreak / longestStreak;

      setMetrics([
        {
          title: "Level",
          value: level,
          progress: levelProgress,
          icon: IconAward,
        },
        {
          title: "Current Streak",
          value: currentStreak,
          progress: streakProgress,
          icon: IconFlame,
        },
        {
          title: "Total Focus",
          value: `${totalHours.toFixed(1)}h`,
          progress: totalHours % 1,
          icon: IconClock,
        },
        {
          title: "Focus Quality",
          value: `${(focusQuality * 100).toFixed(0)}%`,
          progress: focusQuality,
          icon: IconTarget,
        },
      ]);
    };

    load();
  }, [user]);

  if (!metrics.length) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
      {metrics.map((m) => (
        <MetricCard key={m.title} {...m} />
      ))}
    </div>
  );
};

export default TopMetrics;