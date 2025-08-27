import React from 'react';
import { IconBrain } from '@tabler/icons-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Bar
} from 'recharts';
import InsightCard from './InsightCard';
import RechartCustomTooltip from './RechartCustomTooltip';

const FocusMetrics = ({ data }) => {
  const formatFocusLevel = (value) => `${(value * 100).toFixed(2)}`;

  return (
    <InsightCard
      title="Focus Metrics"
      description="Track your focus levels throughout the day to optimize your study schedule"
      icon={IconBrain}
      mentorPromptKey="analytics_insight"
      mentorContext={{ chart: 'focus_metrics', data }}
      dataExplanation={
        <div className="space-y-4">
          <div>
            <h4 className="text-white font-semibold mb-2">Data Structure</h4>
            <pre className="bg-black p-3 rounded-lg text-sm">
              {`{
  time: string,   // Hour of the day (0-23)
  focus: number   // Focus level (0-1)
}`}
            </pre>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Visualization Details</h4>
            <ul className="list-disc pl-4 space-y-2">
              <li>Shows your focus levels throughout the day</li>
              <li>Helps identify your most focused hours</li>
              <li>Useful for scheduling important study sessions</li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Using the Plot</h4>
            <p className="text-white/60 text-sm">
              The curve indicates how focused you typically are at each hour.
              Schedule demanding tasks during peaks and plan breaks when the
              focus line dips.
            </p>
          </div>
        </div>
      }
    >
      <div className="h-[300px] p-8">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
            <XAxis
              dataKey="time"
              stroke="#666"
              label={{
                value: 'Hour of Day',
                position: 'bottom',
                style: { textAnchor: 'middle', fill: '#666' }
              }}
            />
            <YAxis
              stroke="#666"
              label={{
                value: 'Focus Level',
                angle: -90,
                position: 'insideLeft',
                style: { textAnchor: 'middle', fill: '#666' }
              }}
              domain={[0, 1]}
              tickFormatter={(value) => `${(value * 100).toFixed(2)}`}
            />
            <Tooltip content={<RechartCustomTooltip formatter={formatFocusLevel} />} />
            <Area
              type="monotone"
              dataKey="avgFocusRatio"
              name="Avgerage Focus Ratio"
              stroke="#7DCEA0"
              fill="#7DCEA0"
              fillOpacity={0.6}
            />
            <Area
              type="monotone"
              dataKey="avgFocusHours"
              name="Avgerage Focus Hours / Session"
              stroke="#CEABB1"
              fill="#CEABB1"
              fillOpacity={0.2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </InsightCard>
  );
};

export default FocusMetrics; 