import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

const COLORS = ['#8b5cf6', '#f97316', '#10b981', '#3b82f6', '#ef4444', '#eab308'];

const SetDistributionChart = ({ sets = [] }) => {
  const data = sets.map((s) => ({ name: s.title, value: s.cardCount || 0 }));
  if (!data.length) return <p className="text-white/60 text-sm">No sets to chart.</p>;
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie data={data} dataKey="value" outerRadius={80} label>
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(v, n) => [`${v} cards`, n]} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
};

export default SetDistributionChart;