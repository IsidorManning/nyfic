"use client";
import React, { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { fetchStudySessions } from "@/lib/utils/fetching/sessionFetchers";
import { toLocalDayKey } from "@/lib/utils/time";
import { IconAward, IconBook, IconClock, IconTarget } from "@tabler/icons-react";
import MetricCard from "./MetricCard";

const TopMetrics = ({ metrics: presetMetrics }) => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState(() => presetMetrics || []);

  useEffect(() => {
    if (presetMetrics) {
      setMetrics(presetMetrics);
      return;
    }

    const load = async () => {
      if (!user) return;

      // Fetch study sessions including topic info
      const sessions = await fetchStudySessions(user.id, {
        columns:
          "total_seconds, break_time, paused_seconds, start_time, topic_name",
      });

      let totalSeconds = 0;
      let activeSeconds = 0;
      const topicTotals = new Map();
      const dayTotals = new Map();
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - 6);
      let weekTotal = 0;

      sessions.forEach((s) => {
        const total = s.total_seconds ?? 0;
        const breakSec = s.break_time ?? 0;
        const paused = s.paused_seconds ?? 0;
        const start = new Date(s.start_time);
        const topic = s.topic_name || "None";

        totalSeconds += total;
        activeSeconds += Math.max(0, total - breakSec - paused);

        const dayKey = toLocalDayKey(start);
        dayTotals.set(dayKey, (dayTotals.get(dayKey) || 0) + total);

        if (start >= weekStart) {
          weekTotal += total;
          topicTotals.set(topic, (topicTotals.get(topic) || 0) + total);
        }
      });

      const focusQuality = totalSeconds ? activeSeconds / totalSeconds : 0;

      // Calculate level from total hours (10h per level)
      const totalHours = totalSeconds / 3600;
      const level = Math.floor(totalHours / 10) + 1;
      const levelProgress = (totalHours % 10) / 10;

      const avgDailyHours = dayTotals.size
        ? [...dayTotals.values()].reduce((sum, secs) => sum + secs, 0) /
        dayTotals.size /
        3600
        : 0;

      const [topTopic, topTopicSeconds] =
        [...topicTotals.entries()].sort((a, b) => b[1] - a[1])[0] || [];
      const topTopicName = topTopic || "None";
      const topTopicProgress = weekTotal
        ? (topTopicSeconds || 0) / weekTotal
        : 0;

      setMetrics([
        {
          title: "Level",
          value: level,
          progress: levelProgress,
          icon: IconAward,
          tooltip: "Levels increase every 10 hours of total study time. Use them to track long-term progress.",
        },
        {
          title: "Top Topic This Week",
          value: topTopicName,
          progress: topTopicProgress,
          icon: IconBook,
          tooltip: "Topic on which you spent the most time this week. Helps identify your current focus.",
        },
        {
          title: "Avg Daily Study Time",
          value: `${avgDailyHours.toFixed(1)}h`,
          progress: avgDailyHours % 1,
          icon: IconClock,
          tooltip: "Average amount of time you study per day across all tracked sessions. Use it to understand your typical daily commitment.",
        },
        {
          title: "Focus Quality",
          value: `${(focusQuality * 100).toFixed(0)}%`,
          progress: focusQuality,
          icon: IconTarget,
          tooltip: "Active study time divided by total session time. Active time for a session is total_seconds - break_time - paused_seconds. Higher values mean fewer distractions.",
        },
      ]);
    };

    load();
  }, [user, presetMetrics]);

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
