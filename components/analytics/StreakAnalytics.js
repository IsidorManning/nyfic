import React from 'react';
import { IconFlame, IconTrophy, IconChartBar } from '@tabler/icons-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import InsightCard from './InsightCard';
import RechartCustomTooltip from './RechartCustomTooltip';

const StreakAnalytics = ({ streakData }) => {
  const formatDays = (value) => `${value} days`;

  return (
    <InsightCard
      title="Streak Analytics"
      description="Track your study streaks and maintain consistency"
      icon={IconFlame}
      dataExplanation={
        <div className="space-y-4">
          <div>
            <h4 className="text-white font-semibold mb-2">Data Structure</h4>
            <pre className="bg-black p-3 rounded-lg text-sm">
{`{
  date: string,           // Date of study session
  currentStreak: number,  // Current streak length
  longestStreak: number   // Longest streak achieved
}`}
            </pre>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Visualization Details</h4>
            <ul className="list-disc pl-4 space-y-2">
              <li>Shows your current and longest study streaks</li>
              <li>Helps maintain consistent study habits</li>
              <li>Motivates through streak achievements</li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Using the Plot</h4>
            <p className="text-white/60 text-sm">
              Each line represents your running streak and your personal best.
              Try to keep the current streak line climbing toward the longest
              streak to build consistent habits.
            </p>
          </div>
        </div>
      }
    >
      <div className="h-[300px] p-8">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={streakData.streakHistory} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
            <XAxis 
              dataKey="date" 
              stroke="#666"
              tickFormatter={(date) => new Date(date).getDate()}
            />
            <YAxis 
              stroke="#666"
              label={{ 
                value: 'Days', 
                angle: -90, 
                position: 'insideLeft',
                style: { textAnchor: 'middle', fill: '#666' }
              }}
            />
            <Tooltip content={<RechartCustomTooltip formatter={formatDays} />} />
            <Line 
              type="monotone" 
              dataKey="currentStreak" 
              name="Current Streak"
              stroke="#CEABB1" 
              strokeWidth={2}
              dot={false}
            />
            <Line 
              type="monotone" 
              dataKey="longestStreak" 
              name="Longest Streak"
              stroke="#6366f1" 
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </InsightCard>
  );
};

export default StreakAnalytics; 