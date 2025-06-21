import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

const GoalTypeDistribution = ({ goals }) => {
  const goalTypes = goals.reduce((acc, goal) => {
    acc[goal.goal_type] = (acc[goal.goal_type] || 0) + 1;
    return acc;
  }, {});

  const data = Object.entries(goalTypes).map(([type, count]) => ({
    name: type
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' '),
    value: count,
  }));

  const COLORS = ['#CEABAB', '#FFB6C1', '#FFC0CB', '#FFDAB9', '#FFE4E1', '#F0F8FF'];

  return (
    <div className="bg-black p-6 rounded-lg">
      <h3 className="text-xl font-semibold text-white mb-4">Goal Type Distribution</h3>
      <div className="h-64 p-8">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default GoalTypeDistribution;