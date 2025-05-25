import React from 'react';
import { IconBrain, IconClock, IconTarget, IconChartBar } from '@tabler/icons-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import InsightCard from './InsightCard';

const LearningEfficiency = ({ data }) => {
  // Calculate efficiency metrics
  const calculateEfficiency = (sessions) => {
    if (!sessions || sessions.length === 0) return [];

    return sessions.map(session => {
      const timeSpent = session.duration / 3600; // Convert to hours
      const knowledgeGained = session.knowledge_gained || 0;
      const efficiency = knowledgeGained / timeSpent;

      return {
        date: new Date(session.start_time).toLocaleDateString(),
        efficiency,
        timeSpent,
        knowledgeGained,
        focusScore: session.focus_score || 0
      };
    });
  };

  const efficiencyData = calculateEfficiency(data);

  // Calculate average efficiency
  const averageEfficiency = efficiencyData.reduce((acc, curr) => acc + curr.efficiency, 0) / 
    (efficiencyData.length || 1);

  // Calculate best study duration
  const bestDuration = efficiencyData.reduce((best, curr) => {
    return curr.efficiency > best.efficiency ? curr : best;
  }, { efficiency: 0, timeSpent: 0 });

  return (
    <InsightCard
      title="Learning Efficiency"
      description="Track how effectively you're learning"
      icon={IconBrain}
      dataExplanation={
        <div className="space-y-4">
          <div>
            <h4 className="text-white font-semibold mb-2">Efficiency Metrics</h4>
            <p className="text-white/60 text-sm">
              This chart shows your learning efficiency over time, calculated as knowledge gained per hour of study.
              Higher values indicate more effective learning sessions.
            </p>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-black-2 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <IconChartBar className="text-white w-5 h-5" />
              <h4 className="text-white font-medium">Average Efficiency</h4>
            </div>
            <p className="text-2xl font-bold text-white">
              {averageEfficiency.toFixed(2)}
            </p>
            <p className="text-white/60 text-sm">points/hour</p>
          </div>

          <div className="bg-black-2 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <IconClock className="text-white w-5 h-5" />
              <h4 className="text-white font-medium">Best Duration</h4>
            </div>
            <p className="text-2xl font-bold text-white">
              {bestDuration.timeSpent.toFixed(1)}h
            </p>
            <p className="text-white/60 text-sm">for optimal learning</p>
          </div>

          <div className="bg-black-2 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <IconTarget className="text-white w-5 h-5" />
              <h4 className="text-white font-medium">Focus Impact</h4>
            </div>
            <p className="text-2xl font-bold text-white">
              {efficiencyData.reduce((acc, curr) => acc + curr.focusScore, 0) / 
                (efficiencyData.length || 1) * 100}%
            </p>
            <p className="text-white/60 text-sm">average focus</p>
          </div>
        </div>

        {/* Efficiency Chart */}
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={efficiencyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="date" 
                stroke="#666"
                tick={{ fill: '#fff' }}
              />
              <YAxis 
                stroke="#666"
                tick={{ fill: '#fff' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a1a1a',
                  border: '1px solid #333',
                  borderRadius: '8px',
                  color: '#fff'
                }}
              />
              <Line
                type="monotone"
                dataKey="efficiency"
                stroke="#6366f1"
                strokeWidth={2}
                dot={{ fill: '#6366f1' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Focus vs Efficiency */}
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={efficiencyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis 
                dataKey="date" 
                stroke="#666"
                tick={{ fill: '#fff' }}
              />
              <YAxis 
                stroke="#666"
                tick={{ fill: '#fff' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a1a1a',
                  border: '1px solid #333',
                  borderRadius: '8px',
                  color: '#fff'
                }}
              />
              <Bar dataKey="focusScore" fill="#6366f1" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </InsightCard>
  );
};

export default LearningEfficiency;