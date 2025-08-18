"use client";
import React, { useEffect, useState } from 'react';
import { fetchStudyStats } from '@/lib/utils/fetching';
import {
  IconClock,
  IconHourglass,
  IconFlame,
  IconStar,
  IconTrophy,
  IconBook,
  IconBook2,
  IconCalendarTime,
  IconTarget,
} from "@tabler/icons-react";
import { formatDate } from '@/lib/utils/time';

const StudyStats = ({ userId, currentDate }) => {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!userId) return;
    const load = async () => {
      const result = await fetchStudyStats(userId, currentDate);
      setStats(result);
    };
    load();
  }, [userId, currentDate]);

  if (!stats) return null;

  const formatHM = (h) => {
    const hours = Math.floor(h);
    const m = Math.round((h - hours) * 60);
    return `${hours}h ${m}m`;
  };

  const weekRange = stats.bestWeek.week
    ? `${formatDate(new Date(stats.bestWeek.week))} - ${formatDate(new Date(new Date(stats.bestWeek.week).getTime() + 6 * 86400000))}`
    : 'N/A';

  const metrics = [
    {
      label: 'Avg Focus Day',
      value: formatHM(stats.avgHours),
      icon: IconClock,
      color: "#F4B393",
    },
    {
      label: 'Total Focus',
      value: formatHM(stats.totalHours),
      icon: IconHourglass,
      color: "#A7C5EB",
    },
    {
      label: 'Best Streak',
      value: stats.bestStreak,
      icon: IconFlame,
      color: "#B4A7E7",
    },
    {
      label: 'Best Day' + (stats.bestDay ? ` (${formatDate(new Date(stats.bestDay.date))})` : ''),
      value: stats.bestDay
        ? `${formatHM(stats.bestDay.seconds / 3600)}`
        : 'N/A',
      icon: IconStar,
      color: "#CEABB1",
    },
    {
      label: 'Best Week' + (stats.bestWeek.week ? ` (${weekRange})` : ''),
      value: stats.bestWeek.week
        ? `${formatHM(stats.bestWeek.seconds / 3600)}`
        : 'N/A',
      icon: IconTrophy,
      color: "#A3D9B1",
    },
    {
      label: 'This Week',
      value: formatHM(stats.weekSeconds / 3600),
      icon: IconCalendarTime,
      color: "#F0E17A",
    },
    {
      label: 'Weekly Focus Avg',
      value: `${(stats.weekFocusAvg * 100).toFixed(0)}%`,
      icon: IconTarget,
      color: "#FFBF69",
    },
    {
      label: 'Top Topic (Week)',
      value: stats.topTopicWeek || 'None',
      icon: IconBook2,
      color: "#9AD4C2",
    },
    {
      label: 'Top Topic (All time)',
      value: stats.topTopicAllTime || 'None',
      icon: IconBook,
      color: "#F3AFAF",
    },
  ];

  return (
    <div className="lg:pr-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mt-4 w-full">
      {metrics.map(({ label, value, icon: Icon, color }, idx) => (
        <div
          key={label}
          className="aspect-square rounded-lg flex flex-col items-center justify-center text-center"
          style={{ backgroundColor: color }}
        >
          <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white mb-1" />
          <span className="text-sm sm:text-base font-semibold text-white">{value}</span>
          <span className="text-[10px] sm:text-xs text-white/80">{label}</span>
        </div>
      ))}
    </div>
  );
};

export default StudyStats;