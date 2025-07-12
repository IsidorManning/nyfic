import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { IconClock } from '@tabler/icons-react';
import InsightCard from './InsightCard';

const EfficiencyMetrics = ({ data }) => {
  if (!data) return null;

  const {
    avgPausedMinutes,
    avgPauseCount,
    totalPausedMinutes,
    avgBreakMinutes,
    interruptedCount,
    completedCount,
  } = data;

  const pieData = [
    { name: 'Interrupted', value: interruptedCount },
    { name: 'Completed', value: completedCount },
  ];

  const COLORS = ['#CEABB1', '#6366f1'];

  return (
    <InsightCard
      title="Session Efficiency"
      description="Analyze pauses, breaks and session interruptions"
      icon={IconClock}
      dataExplanation={
        <div className="space-y-4">
          <div>
            <h4 className="text-white font-semibold mb-2">Metrics</h4>
            <ul className="list-disc pl-4 space-y-2 text-white/60 text-sm">
              <li>Average paused time and pause count per session</li>
              <li>Total paused minutes across all sessions</li>
              <li>Average break duration per session</li>
              <li>Ratio of interrupted vs completed sessions</li>
            </ul>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-black-2 rounded-lg p-4 text-center">
            <h4 className="text-white text-sm mb-1">Avg. Paused Minutes</h4>
            <p className="text-2xl font-bold text-white">
              {avgPausedMinutes.toFixed(2)}
            </p>
          </div>
          <div className="bg-black-2 rounded-lg p-4 text-center">
            <h4 className="text-white text-sm mb-1">Avg. Pause Count</h4>
            <p className="text-2xl font-bold text-white">
              {avgPauseCount.toFixed(2)}
            </p>
          </div>
          <div className="bg-black-2 rounded-lg p-4 text-center">
            <h4 className="text-white text-sm mb-1">Total Paused Time</h4>
            <p className="text-2xl font-bold text-white">
              {totalPausedMinutes.toFixed(2)}m
            </p>
          </div>
          <div className="bg-black-2 rounded-lg p-4 text-center">
            <h4 className="text-white text-sm mb-1">Avg. Break Minutes</h4>
            <p className="text-2xl font-bold text-white">
              {avgBreakMinutes.toFixed(2)}
            </p>
          </div>
        </div>
        <div className="h-64 p-8">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={80}
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(2)}%`}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </InsightCard>
  );
};

export default EfficiencyMetrics;