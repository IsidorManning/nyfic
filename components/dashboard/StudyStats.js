"use client";
import React, { useEffect, useState } from 'react';
import { fetchStudyStats } from '@/lib/utils/fetching';
import InfoTooltip from '../InfoTooltip';
import {
  IconClock,
  IconHourglass,
  IconStar,
  IconTrophy,
  IconBook,
  IconBook2,
  IconCalendarTime,
  IconTarget,
  IconAward,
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

  const metricGroups = [
    {
      title: 'Performance',
      metrics: [
        {
          label: 'Best Streak',
          value: stats.bestStreak,
          color: "#B4A7E7",
          icon: IconTrophy,
          tooltip: 'Longest run of consecutive study days ever achieved.',
        },
        {
          label: 'Best Day',
          value: stats.bestDay ? formatHM(stats.bestDay.seconds / 3600) : 'N/A',
          color: "#CEABB1",
          icon: IconStar,
          secondary: stats.bestDay ? formatDate(new Date(stats.bestDay.date)) : null,
          tooltip: 'Single day with the highest total focus time.',
        },
      ],
    },
    {
      title: 'Time',
      metrics: [
        {
          label: 'Avg Focus Day',
          value: formatHM(stats.avgHours),
          color: "#F4B393",
          icon: IconClock,
          tooltip: 'Average active study time on days when you studied.',
        },
        {
          label: 'Total Focus',
          value: formatHM(stats.totalHours),
          color: "#A7C5EB",
          icon: IconHourglass,
          tooltip: 'All-time accumulated focus hours.',
        },
        {
          label: 'Best Week',
          value: stats.bestWeek.week ? formatHM(stats.bestWeek.seconds / 3600) : 'N/A',
          color: "#A3D9B1",
          icon: IconAward,
          secondary: stats.bestWeek.week ? weekRange : null,
          tooltip: 'Week with the most focus time recorded.',
        },
      ],
    },
    {
      title: 'Consistency',
      metrics: [
        {
          label: 'Weekly Focus Avg',
          value: `${(stats.weekFocusAvg * 100).toFixed(0)}%`,
          color: "#FFBF69",
          icon: IconTarget,
          tooltip: 'Average percentage of days studied each week.',
        },
        {
          label: 'This Week',
          value: formatHM(stats.weekSeconds / 3600),
          color: "#F0E17A",
          icon: IconCalendarTime,
          tooltip: 'Total focus time accumulated so far this week.',
        },
      ],
    },
    {
      title: 'Topics',
      metrics: [
        {
          label: 'Top Topic',
          value: stats.topTopicAllTime || 'None',
          color: "#F3AFAF",
          icon: IconBook,
          secondary: 'All Time',
          tooltip: 'Topic with the highest total focus time across all sessions.',
        },
        {
          label: 'Top Topic',
          value: stats.topTopicWeek || 'None',
          color: "#9AD4C2",
          icon: IconBook2,
          secondary: 'Week',
          tooltip: 'Topic you focused on the most during the current week.',
        },
      ],
    },
  ];

  return (
    <div className="lg:pr-6 w-full mt-4 space-y-6 flex flex-col space-y-4 items-center border border-theme rounded-lg p-4 mb-8">
      {metricGroups.map((group) => (
        <div
          key={group.title}
          className="w-full"
        >
          <h3 className="text-sm sm:text-lg text-white mb-3 tracking-wider">
            {group.title}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {group.metrics.map(({ label, value, secondary, color, icon: Icon, tooltip }) => (
              <div
                key={`${group.title}-${label}-${secondary}`}
                className="p-3 sm:p-4 bg-primary rounded-md border border-theme flex flex-col items-center justify-center text-center space-y-1"
                style={{ borderColor: color ?? "theme" }}
              >
                <Icon className={`w-5 h-5 sm:w-6 sm:h-6`} style={color ? { color } : "pink"} />
                <span className="text-[10px] sm:text-xs text-grey-3 tracking-wider flex items-center gap-1">
                  {label}
                  {tooltip && <InfoTooltip>{tooltip}</InfoTooltip>}
                </span>
                <span className="text-base sm:text-lg font-bold text-white">{value}</span>
                {secondary && (
                  <span className="text-[10px] sm:text-xs text-white">{secondary}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default StudyStats;