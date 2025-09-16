"use client"
import React, { useState, useEffect, useCallback } from 'react';
import { getUserTimezone } from '@/lib/utils/time';
import { useAuth } from '@/lib/AuthContext';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Button } from '@mui/material';
import { IconArrowRight } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import ResponsiveText from '@/components/ResponsiveText';
import InfoTooltip from '../InfoTooltip';
import UnderlineLink from '@/components/UnderlineLink';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

const AverageStudyTimeHistogram = () => {
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showWeek, setShowWeek] = useState(true);
  const tz = getUserTimezone()

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { data: sessions, error } = await supabase
        .from('study_sessions')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;

      const processData = (sessions) => {
        if (!sessions || sessions.length === 0) {
          return [];
        }
        const dayMap = new Map();
        const weekMap = new Map();

        sessions.forEach(session => {
          const date = new Date(session.start_time);
          const dayOfWeek = date.getDay();
          const hourOfDay = date.getHours();

          // Process by day of week
          if (!dayMap.has(dayOfWeek)) {
            dayMap.set(dayOfWeek, { total: 0, count: 0 });
          }
          const dayData = dayMap.get(dayOfWeek);
          dayData.total += session.total_seconds;
          dayData.count += 1;

          // Process by hour of day
          if (!weekMap.has(hourOfDay)) {
            weekMap.set(hourOfDay, { total: 0, count: 0 });
          }
          const hourData = weekMap.get(hourOfDay);
          hourData.total += session.total_seconds;
          hourData.count += 1;
        });

        const formatData = (map, isWeek) => {
          const result = [];
          const labels = isWeek
            ? Array.from({ length: 24 }, (_, i) => `${i}:00`)
            : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

          for (let i = 0; i < labels.length; i++) {
            const data = map.get(isWeek ? i : i);
            if (data) {
              result.push({
                name: labels[i],
                average: Math.round((data.total / data.count) / 60) // Convert to minutes
              });
            } else {
              result.push({
                name: labels[i],
                average: 0
              });
            }
          }
          return result;
        };

        return showWeek ? formatData(weekMap, true) : formatData(dayMap, false);
      };

      const processedData = processData(sessions);
      setData(processedData);
    } catch (error) {
      console.error('Error fetching study data:', error);
    } finally {
      setLoading(false);
    }
  }, [user, showWeek]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAnalyticsClick = () => {
    router.push('/analytics');
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4">
        <ResponsiveText variant="h5" className="text-primary font-semibold pb-2 flex items-center justify-center gap-2">
          {showWeek ? 'Average Study Time by Hour' : 'Average Study Time by Day'}
          <InfoTooltip>
            Average minutes studied grouped by {showWeek ? 'hour of the day' : 'day of the week'}. Helps reveal when you study most.
          </InfoTooltip>
        </ResponsiveText>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outlined"
            size="small"
            onClick={() => setShowWeek(!showWeek)}
            sx={{
              color: 'var(--color-text-primary)',
              borderColor: 'var(--color-border)',
              '&:hover': {
                borderColor: 'var(--color-pink)',
                color: 'var(--color-pink)',
              },
            }}
          >
            <ResponsiveText variant="button">
              {showWeek ? 'Show by Day' : 'Show by Hour'}
            </ResponsiveText>
          </Button>
          <Button
            variant="outlined"
            size="small"
            onClick={handleAnalyticsClick}
            endIcon={<IconArrowRight size={16} />}
            sx={{
              color: 'var(--color-text-primary)',
              borderColor: 'var(--color-border)',
              '&:hover': {
                borderColor: 'var(--color-pink)',
                color: 'var(--color-pink)',
              },
            }}
          >
            <ResponsiveText variant="button">
              Advanced Analytics
            </ResponsiveText>
          </Button>
        </div>
      </div>
      <div className="h-[200px] sm:h-[250px] md:h-[300px]">
        {loading ? (
          <div className="flex items-center justify-center h-full">Loading...</div>
        ) : data.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center gap-2">
            <ResponsiveText variant="body2">
              No study sessions yet. Start a session to view your study-time patterns.
            </ResponsiveText>
            <UnderlineLink href="/sessions" className="text-pink">
              Start a session
            </UnderlineLink>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, bottom: 0 }} data-testid="study-bar-chart">
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--color-border)"
                opacity={0.5}
              />
              <XAxis
                dataKey="name"
                stroke="var(--color-text-tertiary)"
                tick={{
                  fill: 'var(--color-text-tertiary)',
                  fontSize: 8
                }}
                interval={showWeek ? 2 : 0}
                height={showWeek ? 60 : 30}
              />
              <YAxis
                stroke="var(--color-text-tertiary)"
                tick={{
                  fill: 'var(--color-text-tertiary)',
                  fontSize: 10
                }}

              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-bg-secondary)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '4px',
                  color: 'var(--color-text-primary)',
                  fontSize: 10
                }}
                formatter={(value) => [`${value} minutes`, 'Average']}
              />
              <Bar
                dataKey="average"
                fill="var(--color-pink)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default AverageStudyTimeHistogram; 