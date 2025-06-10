import React from 'react';
import { IconBrain, IconClock, IconChartBar } from '@tabler/icons-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import InsightCard from './InsightCard';
import RechartCustomTooltip from './RechartCustomTooltip';

const ProductivityInsights = ({ productivityData }) => {
  const formatHours = (value) => `${value} hours`;

  return (
    <InsightCard
      title="Productivity Insights"
      description="Analyze your study productivity patterns"
      icon={IconBrain}
      dataExplanation={
        <div className="space-y-4">
          <div>
            <h4 className="text-white font-semibold mb-2">Data Structure</h4>
            <pre className="bg-black p-3 rounded-lg text-sm">
              {`{
                hour: number,           // Hour of the day (0-23)
                productivity: number,   // Productivity score (0-100)
                studyHours: number     // Hours studied
              }`}
            </pre>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Visualization Details</h4>
            <ul className="list-disc pl-4 space-y-2">
              <li>Shows productivity levels throughout the day</li>
              <li>Helps identify optimal study times</li>
              <li>Tracks study hours distribution</li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Using the Plot</h4>
            <p className="text-white/60 text-sm">
              The bars display how focused you were each hour alongside the
              number of hours studied. Compare the heights to discover when you
              tend to work best. Schedule challenging tasks during the hours
              with the highest productivity scores.
            </p>
          </div>
        </div>
      }
    >
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={productivityData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
            <XAxis 
              dataKey="hour" 
              stroke="#666"
              label={{ 
                value: 'Hour of Day', 
                position: 'bottom',
                style: { fill: '#666' }
              }}
            />
            <YAxis 
              stroke="#666"
              label={{ 
                value: 'Productivity', 
                angle: -90, 
                position: 'insideLeft',
                style: { textAnchor: 'middle', fill: '#666' }
              }}
            />
            <Tooltip content={<RechartCustomTooltip formatter={formatHours} />} />
            <Bar 
              dataKey="productivity" 
              name="Productivity Score"
              fill="#CEABB1" 
              radius={[4, 4, 0, 0]}
            />
            <Bar 
              dataKey="studyHours" 
              name="Study Hours"
              fill="#6366f1" 
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </InsightCard>
  );
};

export default ProductivityInsights; 