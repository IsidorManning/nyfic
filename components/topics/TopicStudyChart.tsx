"use client";

import { useMemo } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { CustomBox, CustomTypography } from '@/components/ui';
import type { TopicRecord } from '@/lib/hooks/useTopics';
import type { TopicMetricsMap } from '@/lib/hooks/topics/useTopicMetrics';
import { formatHoursMinutes } from '@/lib/utils/time';

const formatHours = (seconds?: number) => formatHoursMinutes((seconds ?? 0) / 3600);

type TopicStudyChartProps = {
  topics: TopicRecord[];
  metrics: TopicMetricsMap;
  limit?: number;
};

const TopicStudyChart = ({ topics, metrics, limit = 8 }: TopicStudyChartProps) => {
  const data = useMemo(() => {
    const rows = topics
      .map((topic) => ({
        id: topic.id,
        name: topic.name || 'Untitled topic',
        monthSeconds: metrics?.[topic.id]?.monthSeconds ?? 0,
      }))
      .filter((row) => row.monthSeconds > 0)
      .sort((a, b) => b.monthSeconds - a.monthSeconds)
      .slice(0, limit)
      .map((row) => ({ ...row, hours: row.monthSeconds / 3600 }));
    return rows;
  }, [topics, metrics, limit]);

  if (!data.length) {
    return (
      <CustomBox bordered sx={{ p: { xs: 3, md: 4 }, height: '100%' }}>
        <CustomTypography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
          Study time by topic
        </CustomTypography>
        <CustomTypography variant="body2" sx={{ color: 'text.secondary' }}>
          No study time recorded in the last 30 days yet.
        </CustomTypography>
      </CustomBox>
    );
  }

  return (
    <CustomBox bordered sx={{ p: { xs: 3, md: 4 }, height: '100%' }}>
      <CustomTypography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
        Study time by topic
      </CustomTypography>
      <CustomTypography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
        Last 30 days
      </CustomTypography>
      <div style={{ width: '100%', height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 10, left: 20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
            <XAxis type="number" tickFormatter={(value) => `${value.toFixed(1)}h`} stroke="rgba(255,255,255,0.5)" />
            <YAxis dataKey="name" type="category" width={120} tick={{ fill: 'rgba(255,255,255,0.8)', fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.04)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const entry = payload[0]?.payload;
                return (
                  <CustomBox bordered sx={{ p: 1.5 }}>
                    <CustomTypography variant="body2" sx={{ fontWeight: 600 }}>
                      {entry?.name}
                    </CustomTypography>
                    <CustomTypography variant="caption" sx={{ color: 'text.secondary' }}>
                      {formatHours(entry?.monthSeconds ?? 0)}
                    </CustomTypography>
                  </CustomBox>
                );
              }}
            />
            <Bar dataKey="hours" fill="#CEABB1" radius={[0, 6, 6, 0]} maxBarSize={26} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </CustomBox>
  );
};

export default TopicStudyChart;
