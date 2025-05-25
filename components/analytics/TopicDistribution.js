import React from 'react';
import { IconBookOpen } from '@tabler/icons-react';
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

const TopicDistribution = ({ data }) => {
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-black/80 p-3 border border-white/20 rounded-lg">
          <p className="text-white font-medium">{label}</p>
          <p className="text-white/60">
            Study Time: {formatDuration(payload[0].value)}
          </p>
          <p className="text-white/60">
            Sessions: {payload[0].payload.sessions}
          </p>
        </div>
      );
    }
    return null;
  };

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  return (
    <InsightCard
      title="Topic Distribution"
      description="Analyze your study time distribution across different topics"
      icon={IconBookOpen}
      dataExplanation={
        <div className="space-y-4">
          <div>
            <h4 className="text-white font-semibold mb-2">Data Structure</h4>
            <pre className="bg-black p-3 rounded-lg text-sm">
{`{
  topics: [
    {
      name: string,
      studyTime: number, // in seconds
      sessions: number
    }
  ]
}`}
            </pre>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Visualization Details</h4>
            <ul className="list-disc pl-4 space-y-2">
              <li>Shows total study time per topic</li>
              <li>Bar height represents study duration</li>
              <li>Hover to see detailed statistics</li>
              <li>Helps identify focus areas and gaps</li>
            </ul>
          </div>
        </div>
      }
    >
      <div className="h-[400px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
            layout="vertical"
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
            <XAxis
              type="number"
              stroke="#666"
              tickFormatter={(value) => formatDuration(value)}
            />
            <YAxis
              type="category"
              dataKey="name"
              stroke="#666"
              width={150}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar
              dataKey="studyTime"
              fill="#CEABB1"
              radius={[0, 4, 4, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </InsightCard>
  );
};

export default TopicDistribution; 