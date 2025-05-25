import React from 'react';
import InsightCard from './InsightCard';
import { IconTarget, IconCheck, IconClock, IconFlame } from '@tabler/icons-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { motion } from 'framer-motion';

const COLORS = ['#7DCEA0', '#6366f1', '#CEABB1', '#FF6384']; // Green (Completed), Blue (Active), Pink (Failed), Red (Other)

// Custom Tooltip for Pie Chart
const CustomPieTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-black-2 p-3 border border-white/10 rounded-lg text-white text-sm">
        <p className="font-semibold">{data.name}</p>
        <p>{`Count: ${data.value}`}</p>
        <p>{`Percentage: ${(payload[0].percent * 100).toFixed(1)}%`}</p>
      </div>
    );
  }
  return null;
};

// Custom Tooltip for Bar Chart
const CustomBarTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-black-2 p-3 border border-white/10 rounded-lg text-white text-sm">
        <p className="font-semibold">{label}</p>
        <p>{`Count: ${payload[0].value}`}</p>
      </div>
    );
  }
  return null;
};

const GoalAnalytics = ({ goalsData }) => {
  if (!goalsData || goalsData.length === 0) {
    return (
      <InsightCard
        title="Goal Analysis"
        description="Track your progress towards study goals"
        icon={IconTarget}
        dataExplanation={null}
      >
        <div className="text-white/60 text-center py-4">
          No goal data available. Set some study goals to see insights!
        </div>
      </InsightCard>
    );
  }

  // --- Data Processing --- //

  // Goal Status Distribution
  const statusCounts = goalsData.reduce((acc, goal) => {
    acc[goal.goal_status] = (acc[goal.goal_status] || 0) + 1;
    return acc;
  }, {});

  const statusData = Object.keys(statusCounts).map(status => ({
    name: status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()), // Format status name
    value: statusCounts[status]
  }));

  // Goal Type Distribution
  const typeCounts = goalsData.reduce((acc, goal) => {
    acc[goal.goal_type] = (acc[goal.goal_type] || 0) + 1;
    return acc;
  }, {});

  const typeData = Object.keys(typeCounts).map(type => ({
    name: type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()), // Format type name
    value: typeCounts[type]
  }));

  // Active Goal Progress
  const activeGoals = goalsData.filter(goal => goal.goal_status === 'in_progress');

  // --- Render --- //

  return (
    <InsightCard
      title="Goal Analysis"
      description="Track your progress towards study goals"
      icon={IconTarget}
      dataExplanation={
        <div className="space-y-4">
          <div>
            <h4 className="text-white font-semibold mb-2">Goal Data Insights</h4>
            <p className="text-white/60 text-sm">
              This section provides insights into your study goal setting and achievement patterns.
            </p>
          </div>
        </div>
      }
    >
      <div className="space-y-8">
        {/* Goal Distribution Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Goal Status Distribution */}
          <div className="space-y-4">
            <h3 className="text-white font-semibold">Goal Status Distribution</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    label
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomPieTooltip />} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Goal Type Distribution */}
          <div className="space-y-4">
            <h3 className="text-white font-semibold">Goal Type Distribution</h3>
            <div className="h-64 w-full">
               <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={typeData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                      <XAxis dataKey="name" stroke="#666" tick={{ fill: '#fff' }}/>
                      <YAxis stroke="#666" tick={{ fill: '#fff' }}/>
                      <Tooltip content={<CustomBarTooltip />} />
                      <Bar dataKey="value" fill="#6366f1" />
                  </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Active Goal Progress */}
        {activeGoals.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-white font-semibold">Active Goal Progress</h3>
            <div className="space-y-4">
              {activeGoals.map(goal => {
                const progressPercentage = (goal.current_value / goal.target_value) * 100;
                return (
                  <div key={goal.id} className="bg-black-2 p-4 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="text-white font-medium">{goal.title}</h4>
                      <span className="text-white/60 text-sm">{`${goal.current_value} / ${goal.target_value}`}</span>
                    </div>
                    <div className="w-full bg-white/10 rounded-full h-2">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(progressPercentage, 100)}%` }}
                        transition={{ duration: 0.5 }}
                        className={`h-full rounded-full ${
                          progressPercentage >= 100 ? 'bg-green-500' : 'bg-blue-500'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Study Time vs. Goal Hours - Placeholder */}
        {/* This would require linking study session data to goals */}
        {/* <div className="space-y-4">
          <h3 className="text-white font-semibold">Study Time vs. Goal Hours (Completed Goals)</h3>
          </div> */}

      </div>
    </InsightCard>
  );
};

export default GoalAnalytics; 