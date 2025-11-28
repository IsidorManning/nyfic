"use client";

import React, { useEffect, useState } from "react";
import { IconAward, IconBook, IconClock, IconTarget } from "@tabler/icons-react";
import { useAuth } from "@/lib/AuthContext";
import { fetchStudySessions } from "@/lib/utils/fetching/sessionFetchers";
import { toLocalDayKey } from "@/lib/utils/time";
import MetricCard, { type MetricCardProps } from "./MetricCard";
import { CustomGrid } from "@/components/ui";

type StudySessionSummary = {
  total_seconds: number | null;
  break_time: number | null;
  paused_seconds: number | null;
  start_time: string;
  topic_name?: string | null;
};

export interface TopMetric extends Omit<MetricCardProps, "variant"> { }

interface TopMetricsProps {
  metrics?: TopMetric[];
  variant?: "default" | "compact";
}

const TopMetrics: React.FC<TopMetricsProps> = ({ metrics: presetMetrics, variant = "default" }) => {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<TopMetric[]>(() => presetMetrics ?? []);

  useEffect(() => {
    if (presetMetrics) {
      setMetrics(presetMetrics);
      return;
    }

    const load = async () => {
      if (!user) return;

      const sessions = await fetchStudySessions<StudySessionSummary>(user.id, {
        columns: "total_seconds, break_time, paused_seconds, start_time, topic_name",
      });

      let totalSeconds = 0;
      let activeSeconds = 0;
      const topicTotals = new Map<string, number>();
      const dayTotals = new Map<string, number>();
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - 6);
      let weekTotal = 0;

      sessions.forEach((session) => {
        const total = session.total_seconds ?? 0;
        const breakSec = session.break_time ?? 0;
        const paused = session.paused_seconds ?? 0;
        const start = new Date(session.start_time);
        const topic = session.topic_name ?? "None";

        totalSeconds += total;
        activeSeconds += Math.max(0, total - breakSec - paused);

        const dayKey = toLocalDayKey(start);
        dayTotals.set(dayKey, (dayTotals.get(dayKey) ?? 0) + total);

        if (start >= weekStart) {
          weekTotal += total;
          topicTotals.set(topic, (topicTotals.get(topic) ?? 0) + total);
        }
      });

      const focusQuality = totalSeconds ? activeSeconds / totalSeconds : 0;
      const totalHours = totalSeconds / 3_600;
      const level = Math.floor(totalHours / 10) + 1;
      const levelProgress = (totalHours % 10) / 10;

      const avgDailyHours = dayTotals.size
        ? [...dayTotals.values()].reduce((sum, secs) => sum + secs, 0) / dayTotals.size / 3_600
        : 0;

      const [topTopic, topTopicSeconds] =
        [...topicTotals.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
      const topTopicName = topTopic ?? "None";
      const topTopicProgress = weekTotal ? (topTopicSeconds ?? 0) / weekTotal : 0;

      setMetrics([
        {
          title: "Level",
          value: level,
          progress: levelProgress,
          icon: IconAward,
          tooltip:
            "Levels increase every 10 hours of total study time. Use them to track long-term progress.",
        },
        {
          title: "Top Topic This Week",
          value: topTopicName,
          progress: topTopicProgress,
          icon: IconBook,
          tooltip: "Where you spent the most time this week.",
        },
        {
          title: "Avg Daily Study Time",
          value: `${avgDailyHours.toFixed(1)}h`,
          progress: avgDailyHours % 1,
          icon: IconClock,
          tooltip: "Average amount of time you study per day across tracked sessions.",
        },
        {
          title: "Focus Quality",
          value: `${(focusQuality * 100).toFixed(0)}%`,
          progress: focusQuality,
          icon: IconTarget,
          tooltip:
            "Active study time divided by total session time. Higher values mean fewer distractions.",
        },
      ]);
    };

    void load();
  }, [user, presetMetrics]);

  if (!metrics.length) return null;

  const gridSpacing = variant === "compact" ? 2 : 3;
  const itemCols = variant === "compact" ? { xs: 6, sm: 6, md: 6 } : { xs: 12, sm: 6, md: 3 };

  return (
    <CustomGrid container spacing={gridSpacing}>
      {metrics.map((metric) => (
        <CustomGrid
          item
          xs={itemCols.xs}
          sm={itemCols.sm}
          md={itemCols.md}
          key={metric.title}
        >
          <MetricCard {...metric} variant={variant} />
        </CustomGrid>
      ))}
    </CustomGrid>
  );
};

export default TopMetrics;
