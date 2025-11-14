"use client";

import { useMemo } from 'react';
import { alpha } from '@mui/material/styles';

import { CustomBox, CustomStack, CustomTypography, CustomSkeleton } from '@/components/ui';
import type { TopicRecord } from '@/lib/hooks/useTopics';
import type { TopicMetricsMap } from '@/lib/hooks/topics/useTopicMetrics';
import { formatHoursMinutes, formatDate } from '@/lib/utils/time';

type TopicStatsHeaderProps = {
  topics: TopicRecord[];
  metrics: TopicMetricsMap;
  metricsLoading?: boolean;
};

const formatSecondsToLabel = (seconds: number) =>
  formatHoursMinutes(seconds / 3600).replace(/^0h\s/, '');

const TopicStatsHeader = ({ topics, metrics, metricsLoading = false }: TopicStatsHeaderProps) => {
  const { totalTopics, totalSeconds, weekSeconds, activeThisWeek, sessionCount, lastSessionAt } =
    useMemo(() => {
      let totalSecondsAcc = 0;
      let weekSecondsAcc = 0;
      let activeTopics = 0;
      let sessionCountAcc = 0;
      let latestActivity: string | null = null;

      topics.forEach((topic) => {
        const metric = metrics?.[topic.id];
        if (!metric) return;
        totalSecondsAcc += metric.totalSeconds;
        weekSecondsAcc += metric.weekSeconds;
        sessionCountAcc += metric.sessionCount;
        if (metric.weekSeconds > 0) activeTopics += 1;
        if (metric.lastSessionAt) {
          if (!latestActivity || new Date(metric.lastSessionAt) > new Date(latestActivity)) {
            latestActivity = metric.lastSessionAt;
          }
        }
      });

      return {
        totalTopics: topics.length,
        totalSeconds: totalSecondsAcc,
        weekSeconds: weekSecondsAcc,
        activeThisWeek: activeTopics,
        sessionCount: sessionCountAcc,
        lastSessionAt: latestActivity,
      };
    }, [topics, metrics]);

  const cards = [
    {
      label: 'Topics tracked',
      value: totalTopics,
      helper: 'Across all fields',
    },
    {
      label: 'Total study time',
      value: formatSecondsToLabel(totalSeconds),
      helper: 'Lifetime logged hours',
    },
    {
      label: 'Active this week',
      value: activeThisWeek,
      helper: `${formatSecondsToLabel(weekSeconds)} logged`,
    },
    {
      label: 'Sessions logged',
      value: sessionCount,
      helper: lastSessionAt ? `Last: ${formatDate(lastSessionAt)}` : 'No sessions yet',
    },
  ];

  return (
    <CustomStack spacing={1.5} sx={{ width: '100%' }}>
      {cards.map(({ label, value, helper }) => (
        <CustomBox
          key={label}
          bordered
          sx={(theme) => ({
            p: 2,
            borderRadius: 2,
            borderColor: alpha(theme.palette.primary.main, 0.2),
            backgroundColor: alpha(theme.palette.background.paper, 0.9),
            minHeight: 88,
          })}
        >
          {metricsLoading ? (
            <CustomSkeleton height={64} />
          ) : (
            <CustomStack spacing={0.5}>
              <CustomTypography variant="caption" sx={{ color: 'text.secondary', textTransform: 'uppercase' }}>
                {label}
              </CustomTypography>
              <CustomTypography variant="h5" sx={{ fontWeight: 600 }}>
                {value}
              </CustomTypography>
              <CustomTypography variant="caption" sx={{ color: 'text.secondary' }}>
                {helper}
              </CustomTypography>
            </CustomStack>
          )}
        </CustomBox>
      ))}
    </CustomStack>
  );
};

export default TopicStatsHeader;
