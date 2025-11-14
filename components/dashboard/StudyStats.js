"use client";
import React, { useEffect, useState } from 'react';
import { fetchStudyStats } from '@/lib/utils/fetching/analyticsFetchers';
import CustomTooltip from '../CustomTooltip';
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
import { formatDate, formatHoursMinutes } from '@/lib/utils/time';
import { CustomBox, CustomGrid, CustomStack, CustomTypography } from '@/components/ui';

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
          value: stats.bestDay ? formatHoursMinutes(stats.bestDay.seconds / 3600) : 'N/A',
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
          value: formatHoursMinutes(stats.avgHours),
          color: "#F4B393",
          icon: IconClock,
          tooltip: 'Average active study time on days when you studied.',
        },
        {
          label: 'Total Focus',
          value: formatHoursMinutes(stats.totalHours),
          color: "#A7C5EB",
          icon: IconHourglass,
          tooltip: 'All-time accumulated focus hours.',
        },
        {
          label: 'Best Week',
          value: stats.bestWeek.week ? formatHoursMinutes(stats.bestWeek.seconds / 3600) : 'N/A',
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
          value: formatHoursMinutes(stats.weekSeconds / 3600),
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
    <CustomBox bordered sx={{ p: { xs: 3, md: 4 } }} className="w-full mb-8">
      <CustomStack spacing={4}>
        {metricGroups.map((group) => (
          <div key={group.title} className="w-full">
            <CustomTypography
              variant="subtitle1"
              sx={{ mb: 2, letterSpacing: 1.2, textTransform: 'uppercase' }}
            >
              {group.title}
            </CustomTypography>
            <CustomGrid container spacing={2}>
              {group.metrics.map(({ label, value, secondary, color, icon: Icon, tooltip }) => (
                <CustomGrid item xs={12} sm={6} md={4} key={`${group.title}-${label}-${secondary ?? ''}`}>
                  <CustomBox
                    bordered
                    sx={{
                      textAlign: 'center',
                      p: { xs: 2, sm: 3 },
                      borderColor: color ?? 'divider',
                      bgcolor: 'rgba(255,255,255,0.02)',
                      height: '100%',
                    }}
                  >
                    <Icon
                      className="w-5 h-5 sm:w-6 sm:h-6"
                      style={{ color: color ?? '#CEABB1', marginInline: 'auto' }}
                    />
                    <CustomTypography
                      variant="caption"
                      color="text.secondary"
                      sx={{ mt: 1, textTransform: 'uppercase', letterSpacing: 1, display: 'inline-flex', gap: 0.5 }}
                    >
                      {label}
                      {tooltip && <CustomTooltip content={tooltip} icon />}
                    </CustomTypography>
                    <CustomTypography variant="h6" sx={{ mt: 0.5 }}>
                      {value}
                    </CustomTypography>
                    {secondary && (
                      <CustomTypography variant="caption" color="text.secondary">
                        {secondary}
                      </CustomTypography>
                    )}
                  </CustomBox>
                </CustomGrid>
              ))}
            </CustomGrid>
          </div>
        ))}
      </CustomStack>
    </CustomBox>
  );
};

export default StudyStats;
