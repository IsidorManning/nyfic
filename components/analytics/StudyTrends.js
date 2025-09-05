import React from 'react';
import { IconChevronLeft, IconChevronRight, IconTrendingUp } from '@tabler/icons-react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import InsightCard from './InsightCard';
import RechartCustomTooltip from './RechartCustomTooltip';
import { formatDate } from '@/lib/utils/time';

const StudyTrends = ({ data, currentMonth, onMonthChange }) => {
  const formatHours = (value) => `${value.toFixed(2)} hours`;

  const formatMonth = (date) => {
    return formatDate(date, undefined, { month: 'long', year: 'numeric' });
  };

  return (
    <InsightCard
      title="Study Trends"
      description="Track your study patterns and progress over time"
      icon={IconTrendingUp}
      mentorPromptKey="analytics_insight"
      mentorContext={{ chart: 'study_trends', data }}
      dataExplanation={
        <div className="space-y-4">
          <div>
            <h4 className="text-white font-semibold mb-2">Data Structure</h4>
            <pre className="bg-black p-3 rounded-lg text-sm">
              {`{
                date: string,    // Date of study session
                hours: number,   // Hours studied
                trend: number    // Moving average trend
              }`}
            </pre>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Visualization Details</h4>
            <ul className="list-disc pl-4 space-y-2">
              <li>Daily study hours shown as bars</li>
              <li>Trend line shows moving average</li>
              <li>Helps identify patterns and consistency</li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Using the Plot</h4>
            <p className="text-white/60 text-sm">
              Each bar represents the time you studied on that day. Use the
              arrows above the chart to change months. Watch the trend line to
              see whether your overall study time is rising or falling and look
              for gaps that might indicate missed days.
            </p>
          </div>
        </div>
      }
    >
      <div className="flex justify-between items-center mb-4">
        <button
          onClick={() => onMonthChange(-1)}
          className="p-2 text-white hover:text-pink transition-colors"
        >
          <IconChevronLeft size={24} />
        </button>
        <h3 className="text-white font-medium">
          {formatMonth(currentMonth)}
        </h3>
        <button
          onClick={() => onMonthChange(+1)}
          className="p-2 text-white hover:text-pink transition-colors"
        >
          <IconChevronRight size={24} />
        </button>
      </div>

      <div className="h-[300px] p-8">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
            <XAxis
              dataKey="date"
              stroke="#666"
              tick={{ fill: '#666' }}
            />
            <YAxis
              stroke="#666"
              tick={{ fill: '#666' }}
              domain={[0, 'dataMax']}
              tickFormatter={(value) => value.toFixed(2)}
              label={{
                value: 'Hours',
                angle: -90,
                position: 'insideLeft',
                style: { textAnchor: 'middle', fill: '#666' }
              }}
            />
            <Tooltip content={<RechartCustomTooltip formatter={formatHours} />} />
            <Bar
              dataKey="hours"
              name="Study Hours"
              fill="#CEABB1"
              radius={[4, 4, 0, 0]}
            />
            <Line
              type="monotone"
              dataKey="trend"
              name="Trend"
              stroke="#6366f1"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </InsightCard>
  );
};

export default StudyTrends; 