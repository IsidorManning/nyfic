"use client";

import { useMemo } from 'react';
import { alpha } from '@mui/material/styles';

import { CustomBox, CustomStack, CustomTypography, CustomSkeleton } from '@/components/ui';
import type { TopicRecord } from '@/lib/hooks/useTopics';
import type { TopicMetricsMap } from '@/lib/hooks/topics/useTopicMetrics';
import { formatHoursMinutes } from '@/lib/utils/time';

type TopicStatsHeaderProps = {
  topics: TopicRecord[];
  metrics: TopicMetricsMap;
  metricsLoading?: boolean;
};

const formatSecondsToLabel = (seconds: number) =>
  formatHoursMinutes(seconds / 3600).replace(/^0h\s/, '');

const TopicStatsHeader = ({ topics, metrics, metricsLoading = false }: TopicStatsHeaderProps) => {
  const {
    totalTopics,
    totalSeconds,
    weekSeconds,
    activeThisWeek,
    fieldsTracked,
    goalTracked,
    goalOnTrack,
  } = useMemo(() => {
    let totalSecondsAcc = 0;
    let weekSecondsAcc = 0;
    let activeTopics = 0;
    let goalTrackedAcc = 0;
    let goalOnTrackAcc = 0;
    const fields = new Set<string>();

    topics.forEach((topic) => {
      const metric = metrics?.[topic.id];
      if (topic.field) fields.add(String(topic.field));
      if (!metric) return;

      totalSecondsAcc += metric.totalSeconds;
      weekSecondsAcc += metric.weekSeconds;

      if (metric.weekSeconds > 0) activeTopics += 1;
      const weeklyTargetMinutesRaw =
        typeof topic.weekly_target_minutes === 'number'
          ? topic.weekly_target_minutes
          : typeof topic.weekly_target_minutes === 'string'
            ? Number(topic.weekly_target_minutes)
            : 0;
      const weeklyTargetMinutes = Number.isFinite(weeklyTargetMinutesRaw)
        ? weeklyTargetMinutesRaw
        : 0;

      if (weeklyTargetMinutes > 0 || metric.goalProgress !== null) {
        goalTrackedAcc += 1;
        const progressFromMetric =
          metric.goalProgress !== null ? metric.goalProgress : undefined;
        const hasMetGoal =
          typeof progressFromMetric === 'number'
            ? progressFromMetric >= 1
            : weeklyTargetMinutes > 0
              ? metric.weekSeconds >= weeklyTargetMinutes * 60
              : false;
        if (hasMetGoal) {
          goalOnTrackAcc += 1;
        }
      }
    });

    return {
      totalTopics: topics.length,
      totalSeconds: totalSecondsAcc,
      weekSeconds: weekSecondsAcc,
      activeThisWeek: activeTopics,
      fieldsTracked: fields,
      goalTracked: goalTrackedAcc,
      goalOnTrack: goalOnTrackAcc,
    };
  }, [topics, metrics]);

  const fieldCount = fieldsTracked.size;
  const activeShare =
    totalTopics > 0 ? Math.round((activeThisWeek / totalTopics) * 100) : 0;
  const cards = [
    {
      label: 'Topics tracked',
      value: totalTopics,
      helper:
        fieldCount > 0
          ? `Across ${fieldCount} field${fieldCount === 1 ? '' : 's'}`
          : 'No field selected',
    },
    {
      label: 'Active this week',
      value: activeThisWeek,
      helper:
        totalTopics > 0
          ? `${activeShare}% of your topics`
          : 'Add a topic to get started',
    },
    {
      label: 'Hours this week',
      value: formatSecondsToLabel(weekSeconds),
      helper: `${formatSecondsToLabel(totalSeconds)} lifetime`,
    },
    {
      label: 'Goals on track',
      value: goalTracked > 0 ? `${goalOnTrack}/${goalTracked}` : '—',
      helper: goalTracked > 0 ? 'Weekly targets met' : 'No weekly goals set',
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
