import React from 'react';
import InsightCard from './InsightCard';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { IconBrain } from '@tabler/icons-react';

const TopicKnowledge = ({ data }) => {
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const topicData = payload[0].payload;

      return (
        <div className="bg-blackg-2 p-3 border border-theme rounded-lg bg-black">
          <p className="text-white font-semibold">Topic: {label}</p>
          <p className="text-white text-sm">Average Knowledge {topicData.average_knowledge}</p>
          <div className="mt-2 text-pink text-sm">
            {topicData.theoretical != null && <p>Theoretical: {topicData.theoretical}/5</p>}
            {topicData.practical != null && <p>Practical: {topicData.practical}/5</p>}
            {topicData.problem_solving != null && <p>Problem Solving: {topicData.problem_solving}/5</p>}
            {topicData.recent_practice != null && <p>Recent Practice: {topicData.recent_practice}/5</p>}
            {/* Add other relevant topic details if available and desired */}
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <InsightCard
      title="Topic Knowledge Progress"
      description="Track your knowledge level across different topics based on self-assessment or performance."
      icon={IconBrain}
      dataExplanation={
        <div className="space-y-4">
          <div>
            <h4 className="text-white font-semibold mb-2">Data Structure</h4>
            <pre className="bg-black p-3 rounded-lg text-sm">
{`{
  name: string,             // Topic name
  rating: number,          // Calculated average rating (1-5)
  theoretical: number | null, // Theoretical knowledge score (1-5)
  practical: number | null,   // Practical application score (1-5)
  problemSolving: number | null, // Problem solving score (1-5)
  // ... other topic fields like description, field, status
}`}
            </pre>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Visualization Details</h4>
            <ul className="list-disc pl-4 space-y-2">
              <li>Shows the average knowledge level for each topic based on theoretical, practical, and problem solving scores.</li>
              <li>Ratings range from 1 (beginner) to 5 (expert).</li>
              <li>Hover over a bar to see individual scores for each aspect.</li>
              <li>Helps identify areas that need more focus (e.g., strong theoretically but weak in problem solving).</li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Using the Plot</h4>
            <p className="text-white/60 text-sm">
              Check the height of each bar to gauge overall understanding.
              Hovering shows separate scores so you can pinpoint whether theory
              or practice needs attention.
            </p>
          </div>
        </div>
      }
    >
      <div className="h-[300px] mb-6 p-8">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
            <XAxis 
              dataKey="name" 
              stroke="#666"
              angle={-45}
              textAnchor="end"
              height={100}
            />
            <YAxis 
              stroke="#666"
              domain={[0, 5]} // Assuming ratings are out of 5
              ticks={[1, 2, 3, 4, 5]}
              label={{
                value: 'Average Knowledge Level',
                angle: -90,
                position: 'insideLeft',
                style: { textAnchor: 'middle', fill: '#666' }
              }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar 
              dataKey="average_knowledge" 
              fill="#FCD34D" 
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </InsightCard>
  );
};

export default TopicKnowledge; 