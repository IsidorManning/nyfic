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
import RechartCustomTooltip from './RechartCustomTooltip';

const TopicDistribution = ({ data }) => {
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
      mentorPromptKey="analytics_insight"
      mentorContext={{ chart: 'topic_distribution', data }}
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
          <div>
            <h4 className="text-white font-semibold mb-2">Using the Plot</h4>
            <p className="text-white/60 text-sm">
              Longer bars mean you have spent more time on that topic. Hover a
              bar to see the exact duration. Use this view to balance your study
              time across subjects.
            </p>
          </div>
        </div>
      }
    >
      <div className="h-[400px] p-8">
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
            <Tooltip content={<RechartCustomTooltip formatter={formatDuration} />} />
            <Bar
              dataKey="studyTime"
              name="Study Time"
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