"use client"
import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { IconBook, IconClock, IconBrain } from '@tabler/icons-react';

const COLORS = ['#CEABB1', '#6366f1', '#7DCEA0', '#F59E0B'];

const TopicOverview = ({ topics }) => {
  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    console.log(hours, minutes)
    return `${hours}h ${minutes}m`;
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-black/80 p-3 border border-theme rounded-lg">
          <p className="text-white font-medium">{label}</p>
          <p className="text-white/60">
            Study Time: {formatDuration(payload[0].value)}
          </p>
        </div>
      );
    }
    return null;
  };

  // Process data for the bar chart (top 5 topics by study time)
  const studyTimeData = topics
    .map(topic => ({
      name: topic.name,
      studyTime: topic.total_study_time || 0
    }))
    .sort((a, b) => b.studyTime - a.studyTime)
    .slice(0, 10);

  // Process data for the pie chart (status distribution)
  const statusData = topics.reduce((acc, topic) => {
    const status = topic.status || 'not_started';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});

  const pieData = Object.entries(statusData).map(([status, count]) => ({
    name: status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
    value: count
  }));

  // Calculate average knowledge level
  const avgKnowledge = topics.reduce((sum, topic) => {
    return sum + (
      (topic.theoretical || 0) +
      (topic.practical || 0) +
      (topic.problem_solving || 0) +
      (topic.recent_practice || 0)
    ) / 4;
  }, 0) / topics.length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
      {/* Study Time Distribution */}
      <div className="bg-black-2 rounded-lg border border-theme p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <IconClock className="text-pink" size={20} />
          <h3 className="text-white font-semibold text-base sm:text-lg">Study Time Distribution</h3>
        </div>
        <div className="h-[250px] sm:h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={studyTimeData}
              margin={{ top: 20, right: 20, left: 20, bottom: 5 }}
              layout="vertical"
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis
                type="number"
                stroke="#666"
                tickFormatter={(value) => formatDuration(value)}
                tick={{ fontSize: 12 }}
                axisLine={{ stroke: '#666' }}
                tickLine={{ stroke: '#666' }}
              />
              <YAxis
                type="category"
                dataKey="name"
                stroke="#666"
                width={100}
                tick={{ fontSize: 12 }}
                axisLine={{ stroke: '#666' }}
                tickLine={{ stroke: '#666' }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar
                dataKey="studyTime"
                fill="#CEABB1"
                radius={[0, 4, 4, 0]}
                maxBarSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Status Distribution */}
      <div className="bg-black-2 rounded-lg border border-theme p-4 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <IconBook className="text-pink" size={20} />
          <h3 className="text-white font-semibold text-base sm:text-lg">Learning Status</h3>
        </div>
        <div className="h-[250px] sm:h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={70}
                paddingAngle={5}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-black/80 p-3 border border-theme rounded-lg">
                        <p className="text-white font-medium">{payload[0].name}</p>
                        <p className="text-white/60">
                          Topics: {payload[0].value}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="flex flex-wrap justify-center gap-3 mt-4">
          {pieData.map((entry, index) => (
            <div key={entry.name} className="flex items-center gap-2">
              <div
                className="w-2 h-2 sm:w-3 sm:h-3 rounded-full"
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              />
              <span className="text-white/60 text-xs sm:text-sm">{entry.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Knowledge Level Summary */}
      <div className="bg-black-2 rounded-lg border border-theme p-4 sm:p-6 lg:col-span-2">
        <div className="flex items-center gap-2 mb-4">
          <IconBrain className="text-pink" size={20} />
          <h3 className="text-white font-semibold text-base sm:text-lg">Knowledge Level Summary</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {['theoretical', 'practical', 'problem_solving', 'recent_practice'].map((aspect) => {
            const avg = topics.reduce((sum, topic) => sum + (topic[aspect] || 0), 0) / topics.length;
            return (
              <div key={aspect} className="text-center">
                <div className="text-xl sm:text-2xl font-bold text-white mb-1">
                  {avg.toFixed(1)}
                </div>
                <div className="text-white/60 text-xs sm:text-sm">
                  {aspect.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TopicOverview; 