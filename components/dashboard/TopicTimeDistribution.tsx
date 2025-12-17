"use client";
import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { useAuth } from '@/lib/AuthContext';
import { SelectChangeEvent } from '@mui/material';
import { useTopics, type TopicRecord } from '@/lib/hooks/useTopics';
import CustomDropdown from '@/components/ui/CustomDropdown';
import CustomTooltip from '../CustomTooltip';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { ChartTooltipSurface, CustomBox, CustomTypography } from '@/components/ui';
import DemoInteractionLock from '@/components/demo/DemoInteractionLock';

const supabase = createBrowserSupabase();

type ChartDataPoint = {
  date: string;
  hours: number;
};

type DemoSeriesByTopicAndRange = Record<
  string,
  Record<string, ChartDataPoint[] | undefined>
> & {
  __all?: Record<string, ChartDataPoint[]>;
};

type RangeOptionValue = 'week' | 'month' | 'year';

type TopicTimeDistributionProps = {
  demoTopics?: TopicRecord[];
  demoData?: ChartDataPoint[];
  demoSeriesByTopicAndRange?: DemoSeriesByTopicAndRange;
  defaultRange?: RangeOptionValue;
  topics?: TopicRecord[];
};

const RANGE_OPTIONS: { value: RangeOptionValue; label: string }[] = [
  { value: 'week', label: 'Last Week' },
  { value: 'month', label: 'Last Month' },
  { value: 'year', label: 'Last Year' },
];

type StudySession = {
  start_time: string | null;
  total_seconds: number | null;
};

const formatHoursLabel = (value: number) => `${value.toFixed(2)}h`;

const TopicDistributionTooltip: React.FC<TooltipProps<number, string>> = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const datum = payload[0];
  const hoursValue = typeof datum?.value === 'number' ? datum.value : Number(datum?.value) || 0;
  const label =
    typeof datum?.payload?.date === 'string'
      ? datum.payload.date
      : typeof datum?.name === 'string'
        ? datum.name
        : '';

  return (
    <ChartTooltipSurface className="min-w-[160px]">
      <div className="text-[11px] uppercase tracking-wide text-white/60">{label}</div>
      <div className="mt-1 text-base font-semibold text-white">{formatHoursLabel(hoursValue)}</div>
      <div className="mt-0.5 text-[11px] text-white/60">Hours logged</div>
    </ChartTooltipSurface>
  );
};

const TopicTimeDistribution: React.FC<TopicTimeDistributionProps> = ({
  demoTopics,
  demoData,
  demoSeriesByTopicAndRange,
  defaultRange = 'month',
  topics: topicsProp,
}) => {
  const { user } = useAuth();
  const isDemo = Boolean(
    demoTopics?.length ||
    demoData?.length ||
    (demoSeriesByTopicAndRange &&
      Object.keys(demoSeriesByTopicAndRange).length),
  );
  const shouldFetchTopics = !isDemo && !topicsProp;
  const { topics: fetchedTopics = [] } = useTopics(shouldFetchTopics ? user : null);

  const topics = useMemo(() => {
    if (demoTopics) return demoTopics;
    if (topicsProp) return topicsProp;
    return fetchedTopics;
  }, [demoTopics, topicsProp, fetchedTopics]);

  const userId = user?.id ?? null;
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  const [range, setRange] = useState<RangeOptionValue>(defaultRange);
  const [data, setData] = useState<ChartDataPoint[]>(() => demoData ?? []);
  const lastFetchKeyRef = useRef<string | null>(null);

  const resolveTopicId = useCallback((topic?: TopicRecord | null): string => {
    if (!topic) return '';
    return topic.topic_id ?? topic.id ?? '';
  }, []);

  useEffect(() => {
    if (!topics.length) {
      setSelectedTopic('');
      return;
    }
    setSelectedTopic((prev) => {
      if (prev) return prev;
      return resolveTopicId(topics[0]) || '';
    });
  }, [topics, resolveTopicId]);

  const resolveDemoSeries = useCallback((): boolean => {
    if (!isDemo) return false;
    const currentTopicId =
      selectedTopic || (topics.length ? resolveTopicId(topics[0]) : '');
    let series: ChartDataPoint[] = [];
    if (demoSeriesByTopicAndRange && currentTopicId) {
      const topicSeries = demoSeriesByTopicAndRange[currentTopicId] || {};
      series =
        topicSeries[range] ??
        topicSeries.default ??
        (demoSeriesByTopicAndRange.__all?.[range] ?? []);
    } else if (demoData) {
      series = demoData;
    }
    setData(series || []);
    return true;
  }, [
    demoData,
    demoSeriesByTopicAndRange,
    isDemo,
    resolveTopicId,
    selectedTopic,
    topics,
    range,
  ]);

  const fetchData = useCallback(async () => {
    if (isDemo) return;
    if (!userId || !selectedTopic) return;
    const now = new Date();
    const start = new Date(now);
    if (range === 'week') start.setDate(now.getDate() - 6);
    else if (range === 'month') start.setMonth(now.getMonth() - 1);
    else if (range === 'year') start.setFullYear(now.getFullYear() - 1);

    try {
      const { data: sessions, error } = await supabase
        .from('study_sessions')
        .select('start_time,total_seconds')
        .eq('user_id', userId)
        .eq('topic_id', selectedTopic)
        .gte('start_time', start.toISOString())
        .lte('start_time', now.toISOString());
      if (error) throw error;

      const result: ChartDataPoint[] = [];
      if (range === 'year') {
        const months: string[] = [];
        const iter = new Date(start);
        iter.setDate(1);
        while (iter <= now) {
          months.push(
            `${iter.getFullYear()}-${String(iter.getMonth() + 1).padStart(2, '0')}`,
          );
          iter.setMonth(iter.getMonth() + 1);
        }
        months.forEach((m) => result.push({ date: m, hours: 0 }));
        const sessionRows = (sessions ?? []) as StudySession[];
        sessionRows.forEach((s) => {
          const d = new Date(s.start_time ?? '');
          const label = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          const entry = result.find((r) => r.date === label);
          if (entry) entry.hours += (s.total_seconds ?? 0) / 3600;
        });
      } else {
        const diff = Math.round((now.getTime() - start.getTime()) / 86400000);
        for (let i = 0; i <= diff; i++) {
          const d = new Date(start);
          d.setDate(start.getDate() + i);
          const label = d.toISOString().split('T')[0] ?? '';
          result.push({ date: label, hours: 0 });
        }
        const sessionRows = (sessions ?? []) as StudySession[];
        sessionRows.forEach((s) => {
          const label = s.start_time?.split('T')[0] ?? '';
          const entry = result.find((r) => r.date === label);
          if (entry) entry.hours += (s.total_seconds ?? 0) / 3600;
        });
      }

      setData(result);
    } catch (err) {
      console.error('Error fetching topic study time', err);
      setData([]);
    }
  }, [userId, selectedTopic, range, isDemo]);

  useEffect(() => {
    if (resolveDemoSeries()) return;
    const fetchKey = `${userId ?? 'anon'}:${selectedTopic}:${range}`;
    if (lastFetchKeyRef.current === fetchKey) return;
    lastFetchKeyRef.current = fetchKey;
    fetchData();
  }, [fetchData, resolveDemoSeries, userId, selectedTopic, range]);

  useEffect(() => {
    if (!user || !topics.length || selectedTopic) return;
    const randomTopic = topics[Math.floor(Math.random() * topics.length)];
    setSelectedTopic(resolveTopicId(randomTopic));
  }, [user, topics, selectedTopic, resolveTopicId]);

  const handleTopicChange = (
    event: SelectChangeEvent<string | number>,
    _child: ReactNode,
  ) => {
    setSelectedTopic(String(event.target.value));
  };

  const handleRangeChange = (
    event: SelectChangeEvent<string | number>,
    _child: ReactNode,
  ) => {
    setRange(event.target.value as RangeOptionValue);
  };

  if (!topics.length) {
    return (
      <CustomBox bordered sx={{ p: { xs: 3, md: 4 }, textAlign: 'center' }}>
        <CustomTypography variant="h6">
          No topics yet. Create one to view topic-specific study time.
        </CustomTypography>
      </CustomBox>
    );
  }

  return (
    <CustomBox bordered sx={{ p: { xs: 3, md: 4 } }}>
      <div className="flex flex-col lg:flex-row sm:items-center sm:justify-between gap-4 mb-4">
        <h3 className="text-white flex items-center gap-2 text-xl sm:text-2xl font-semibold leading-tight">
          Topic Study Time
          <CustomTooltip
            content="Shows hours spent on the selected topic over the chosen range. Use it to balance your study focus."
            icon
          />
        </h3>
        <div className="flex gap-2 w-full sm:w-auto">
          {isDemo ? (
            <DemoInteractionLock className="w-full" placement="bottom">
              <CustomDropdown
                label="Topic"
                value={selectedTopic}
                onChange={handleTopicChange}
                options={topics.map((t) => ({
                  value: t.topic_id ?? t.id ?? '',
                  label: t.name ?? 'Untitled topic',
                }))}
                sx={{ minWidth: 140 }}
              />
            </DemoInteractionLock>
          ) : (
            <CustomDropdown
              label="Topic"
              value={selectedTopic}
              onChange={handleTopicChange}
              options={topics.map((t) => ({
                value: t.topic_id ?? t.id ?? '',
                label: t.name ?? 'Untitled topic',
              }))}
              sx={{ minWidth: 140 }}
            />
          )}
          {isDemo ? (
            <DemoInteractionLock className="w-full" placement="bottom">
              <CustomDropdown
                label="Range"
                value={range}
                onChange={handleRangeChange}
                options={RANGE_OPTIONS}
                sx={{ minWidth: 140 }}
              />
            </DemoInteractionLock>
          ) : (
            <CustomDropdown
              label="Range"
              value={range}
              onChange={handleRangeChange}
              options={RANGE_OPTIONS}
              sx={{ minWidth: 140 }}
            />
          )}
        </div>
      </div>
      <div className="h-[200px] sm:h-[250px] md:h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.5} />
            <XAxis
              dataKey="date"
              stroke="var(--color-text-tertiary)"
              tick={{ fill: 'var(--color-text-tertiary)', fontSize: 10 }}
            />
            <YAxis
              stroke="var(--color-text-tertiary)"
              tick={{ fill: 'var(--color-text-tertiary)', fontSize: 10 }}
            />
            <Tooltip content={<TopicDistributionTooltip />} cursor={{ fill: 'var(--color-pink)', opacity: 0.08 }} />
            <Bar dataKey="hours" fill="var(--color-pink)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </CustomBox>
  );
};

export type { TopicTimeDistributionProps };
export default TopicTimeDistribution;
