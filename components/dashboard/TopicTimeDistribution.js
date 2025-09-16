"use client";
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { useTopics } from '@/lib/hooks/useTopics';
import CustomDropdown from '@/components/ui/CustomDropdown';
import ResponsiveText from '@/components/ResponsiveText';
import InfoTooltip from '../InfoTooltip';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import Link from 'next/link';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

const RANGE_OPTIONS = [
  { value: 'week', label: 'Last Week' },
  { value: 'month', label: 'Last Month' },
  { value: 'year', label: 'Last Year' },
];

const TopicTimeDistribution = () => {
  const { user } = useAuth();
  const { topics } = useTopics(user);
  const [selectedTopic, setSelectedTopic] = useState(() => topics[0]?.topic_id || '');
  const [range, setRange] = useState('month');
  const [data, setData] = useState([]);

  const fetchData = useCallback(async () => {
    if (!user || !selectedTopic || !topics.length) return;
    const now = new Date();
    const start = new Date(now);
    if (range === 'week') start.setDate(now.getDate() - 6);
    else if (range === 'month') start.setMonth(now.getMonth() - 1);
    else if (range === 'year') start.setFullYear(now.getFullYear() - 1);

    try {
      const { data: sessions, error } = await supabase
        .from('study_sessions')
        .select('start_time,total_seconds')
        .eq('user_id', user.id)
        .eq('topic_id', selectedTopic)
        .gte('start_time', start.toISOString())
        .lte('start_time', now.toISOString());
      if (error) throw error;

      const result = [];
      if (range === 'year') {
        const months = [];
        const iter = new Date(start);
        iter.setDate(1);
        while (iter <= now) {
          months.push(`${iter.getFullYear()}-${String(iter.getMonth() + 1).padStart(2, '0')}`);
          iter.setMonth(iter.getMonth() + 1);
        }
        months.forEach((m) => result.push({ date: m, hours: 0 }));
        sessions.forEach((s) => {
          const d = new Date(s.start_time);
          const label = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          const entry = result.find((r) => r.date === label);
          if (entry) entry.hours += (s.total_seconds || 0) / 3600;
        });
      } else {
        const diff = Math.round((now - start) / 86400000);
        for (let i = 0; i <= diff; i++) {
          const d = new Date(start);
          d.setDate(start.getDate() + i);
          const label = d.toISOString().split('T')[0];
          result.push({ date: label, hours: 0 });
        }
        sessions.forEach((s) => {
          const label = s.start_time.split('T')[0];
          const entry = result.find((r) => r.date === label);
          if (entry) entry.hours += (s.total_seconds || 0) / 3600;
        });
      }

      setData(result);
    } catch (err) {
      console.error('Error fetching topic study time', err);
      setData([]);
    }
  }, [user, selectedTopic, range, topics.length]);

  useEffect(() => {
    if (!user || !topics.length || selectedTopic) return;
    const randomTopic = topics[Math.floor(Math.random() * topics.length)];
    setSelectedTopic(randomTopic.topic_id);
  }, [user, topics, selectedTopic]);

  useEffect(() => {
    if (!topics.length) return;
    fetchData();
  }, [fetchData, topics.length]);

  const formatHours = (v) => `${v.toFixed(2)}h`;

  if (!topics.length) {
    return (
      <div className="text-center text-white">
        No topics yet.{' '}
        <Link href="/topics" className="underline">
          Create one
        </Link>{' '}
        to view topic-specific study time.
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
        <ResponsiveText variant="h5" className="text-white flex items-center gap-2">
          Topic Study Time
          <InfoTooltip>
            Shows hours spent on the selected topic over the chosen range. Use it to balance your study focus.
          </InfoTooltip>
        </ResponsiveText>
        <div className="flex gap-2 w-full sm:w-auto">
          <CustomDropdown
            label="Topic"
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            options={topics.map((t) => ({ value: t.topic_id, label: t.name }))}
            sx={{ minWidth: 120 }}
          />
          <CustomDropdown
            label="Range"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            options={RANGE_OPTIONS}
            sx={{ minWidth: 120 }}
          />
        </div>
      </div>
      <div className="h-[200px] sm:h-[250px] md:h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.5} />
            <XAxis dataKey="date" stroke="var(--color-text-tertiary)" tick={{ fill: 'var(--color-text-tertiary)', fontSize: 10 }} />
            <YAxis stroke="var(--color-text-tertiary)" tick={{ fill: 'var(--color-text-tertiary)', fontSize: 10 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-bg-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: '4px',
                color: 'var(--color-text-primary)',
                fontSize: 10,
              }}
              formatter={formatHours}
            />
            <Bar dataKey="hours" fill="var(--color-pink)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default TopicTimeDistribution;