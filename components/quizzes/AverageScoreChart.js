import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

const COLORS = ['#4ade80', '#ef4444'];

const AverageScoreChart = ({ score = 0 }) => {
  const data = [
    { name: 'Correct', value: score },
    { name: 'Oops', value: 100 - score },
  ];

  const renderLabel = ({ cx, cy }) => (
    <text x={cx} y={cy} fill="white" textAnchor="middle" dominantBaseline="central" className="text-lg">
      {`${score}%`}
    </text>
  );

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          innerRadius={50}
          outerRadius={80}
          startAngle={90}
          endAngle={-270}
          labelLine={false}
          label={renderLabel}
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(v) => `${v}%`} />
      </PieChart>
    </ResponsiveContainer>
  );
};

export default AverageScoreChart;