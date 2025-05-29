"use client"
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { IconButton, Button } from '@mui/material';
import { IconArrowRight } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';

const AverageStudyTimeHistogram = () => {
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showWeek, setShowWeek] = useState(true);

  useEffect(() => {
    fetchData();
  }, [user, showWeek]);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { data: sessions, error } = await supabase
        .from('study_sessions')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;

      const processedData = processData(sessions);
      setData(processedData);
    } catch (error) {
      console.error('Error fetching study data:', error);
    } finally {
      setLoading(false);
    }
  };

  const processData = (sessions) => {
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
      dayData.total += session.duration_seconds;
      dayData.count += 1;

      // Process by hour of day
      if (!weekMap.has(hourOfDay)) {
        weekMap.set(hourOfDay, { total: 0, count: 0 });
      }
      const hourData = weekMap.get(hourOfDay);
      hourData.total += session.duration_seconds;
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

  const handleAnalyticsClick = () => {
    router.push('/analytics');
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-primary">
          {showWeek ? 'Average Study Time by Hour' : 'Average Study Time by Day'}
        </h3>
        <div className="flex gap-2">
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
            {showWeek ? 'Show by Day' : 'Show by Hour'}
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
            Advanced Analytics
          </Button>
        </div>
      </div>
      <div className="h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid 
              strokeDasharray="3 3" 
              stroke="var(--color-border)"
              opacity={0.5}
            />
            <XAxis 
              dataKey="name" 
              stroke="var(--color-text-tertiary)"
              tick={{ fill: 'var(--color-text-tertiary)' }}
            />
            <YAxis 
              stroke="var(--color-text-tertiary)"
              tick={{ fill: 'var(--color-text-tertiary)' }}
              label={{ 
                value: 'Minutes', 
                angle: -90, 
                position: 'insideLeft',
                fill: 'var(--color-text-tertiary)'
              }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--color-bg-secondary)',
                border: '1px solid var(--color-border)',
                borderRadius: '4px',
                color: 'var(--color-text-primary)'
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
      </div>
    </div>
  );
};

export default AverageStudyTimeHistogram; 