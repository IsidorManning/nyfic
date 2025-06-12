import React from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { IconClock } from '@tabler/icons-react';
import InsightCard from './InsightCard';
import RechartCustomTooltip from './RechartCustomTooltip';

const AddedTimeAnalytics = ({ data }) => {
  if (!data) return null;

  const average_added_minutes = () => {
    const sum = 0
    for (const session in data) {
      sum += session.added_time
    }
    return sum / data.length
  }

  const COLORS = ['#6366f1', '#CEABB1'];

  const formatMinutes = (value) => `${value.toFixed(1)} min`;

  return (
    <InsightCard
      title="Added Time Patterns"
      description="See how often you extend study sessions"
      icon={IconClock}
      dataExplanation={
        <div className="space-y-4">
          <div>
            <h4 className="text-white font-semibold mb-2">Metrics</h4>
            <ul className="list-disc pl-4 space-y-2 text-white/60 text-sm">
              <li>Distribution of sessions with added time</li>
              <li>When during the week you add the most time</li>
              <li>Average extra minutes per session</li>
            </ul>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-black-2 rounded-lg p-4 text-center">
            <h4 className="text-white text-sm mb-1">Avg. Minutes Added</h4>
            <p className="text-2xl font-bold text-white">
              {data.avgAddedMinutes.toFixed(1)}
            </p>
          </div>
          <div className="bg-black-2 rounded-lg p-4 text-center">
            <h4 className="text-white text-sm mb-1">Avg. When Added</h4>
            <p className="text-2xl font-bold text-white">
              {data.avgAddedMinutesWhenAdded.toFixed(1)}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.pie}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={80}
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  dataKey="value"
                >
                  {data.pie.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.histogram} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                <XAxis dataKey="day" stroke="#666" />
                <YAxis
                  stroke="#666"
                  label={{
                    value: 'Minutes',
                    angle: -90,
                    position: 'insideLeft',
                    style: { textAnchor: 'middle', fill: '#666' }
                  }}
                />
                <Tooltip content={<RechartCustomTooltip formatter={formatMinutes} />} />
                <Bar dataKey="minutes" name="Added Minutes" fill="#CEABB1" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </InsightCard>
  );
};

export default AddedTimeAnalytics;