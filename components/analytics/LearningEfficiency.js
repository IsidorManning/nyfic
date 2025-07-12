import React from 'react';
import { IconBrain, IconClock, IconChartBar } from '@tabler/icons-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import InsightCard from './InsightCard';
import RechartCustomTooltip from './RechartCustomTooltip';

/**
 * LearningEfficiency
 *
 * This component calculates learning efficiency based on study sessions and
 * knowledge ratings from the topics table. Efficiency is defined as the average
 * topic rating gained for each hour studied during the month.
 */
const LearningEfficiency = ({ sessions = [], topics = [], currentMonth }) => {
  const getHours = (session) => {
    if (session.total_seconds != null) return session.total_seconds / 3600;
    if (session.duration != null) return session.duration / 3600;
    if (session.hours != null) return session.hours;
    return 0;
  };

  const calcTopicRating = (topic) => {
    const scores = [
      topic.theoretical,
      topic.practical,
      topic.problem_solving,
      topic.recent_practice,
    ].filter((v) => typeof v === 'number');
    return scores.length > 0
      ? scores.reduce((a, b) => a + b, 0) / scores.length
      : 0;
  };

  const averageTopicRating =
    topics.length > 0
      ? topics.reduce((sum, t) => sum + calcTopicRating(t), 0) / topics.length
      : 0;

  const startOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  );
  const endOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0
  );

  const daysInMonth = endOfMonth.getDate();

  // Aggregate study hours per day
  const dailyStudy = Array.from({ length: daysInMonth }, (_, i) => {
    const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), i + 1);
    const dateStr = date.toISOString().split('T')[0];
    const daySessions = sessions.filter((s) => s.start_time && s.start_time.startsWith(dateStr));
    const hours = daySessions.reduce((acc, s) => acc + getHours(s), 0);
    return { date: date.toLocaleDateString(), hours };
  });

  // Efficiency = average topic rating per hour studied on that day
  const efficiencyData = dailyStudy.map((d) => ({
    date: d.date,
    efficiency: d.hours > 0 ? averageTopicRating / d.hours : 0,
    hours: d.hours,
    rating: averageTopicRating,
  }));

  const averageEfficiency =
    efficiencyData.length > 0
      ? efficiencyData.reduce((sum, d) => sum + d.efficiency, 0) / efficiencyData.length
      : 0;

  const averageStudyPerDay =
    dailyStudy.length > 0
      ? dailyStudy.reduce((sum, d) => sum + d.hours, 0) / dailyStudy.length
      : 0;

  const longestSessionAll = sessions.reduce(
    (max, s) => Math.max(max, getHours(s)),
    0
  );

  const longestSessionMonth = sessions
    .filter((s) => {
      const start = new Date(s.start_time);
      return start >= startOfMonth && start <= endOfMonth;
    })
    .reduce((max, s) => Math.max(max, getHours(s)), 0);

  const formatHours = (h) => `${h.toFixed(2)}h`;
  const formatEfficiency = (e) => e.toFixed(2);
  const formatRating = (r) => r.toFixed(2);

  return (
    <InsightCard
      title="Learning Efficiency"
      description="Relates study time to your average topic ratings"
      icon={IconBrain}
      dataExplanation={
        <div className="space-y-4">
          <div>
            <h4 className="text-white font-semibold mb-2">Metrics</h4>
            <ul className="list-disc pl-4 space-y-2 text-white/60 text-sm">
              <li>Efficiency = average topic rating / hours studied</li>
              <li>Average study time per day this month</li>
              <li>Longest session overall and for the current month</li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Using the Plots</h4>
            <p className="text-white/60 text-sm">
              The line chart shows efficiency for each day. The bar chart below
              illustrates how your overall knowledge rating has stayed or
              changed through the month.
            </p>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-black-2 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <IconChartBar className="text-white w-5 h-5" />
              <h4 className="text-white font-medium">Average Efficiency</h4>
            </div>
            <p className="text-2xl font-bold text-white">
              {formatEfficiency(averageEfficiency)}
            </p>
            <p className="text-white/60 text-sm">rating/hour</p>
          </div>
          <div className="bg-black-2 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <IconClock className="text-white w-5 h-5" />
              <h4 className="text-white font-medium">Avg. Study/Day</h4>
            </div>
            <p className="text-2xl font-bold text-white">
              {formatHours(averageStudyPerDay)}
            </p>
            <p className="text-white/60 text-sm">this month</p>
          </div>
          <div className="bg-black-2 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <IconClock className="text-white w-5 h-5" />
              <h4 className="text-white font-medium">Longest Session</h4>
            </div>
            <p className="text-2xl font-bold text-white">
              {formatHours(longestSessionAll)}
            </p>
            <p className="text-white/60 text-sm">all time / {formatHours(longestSessionMonth)} this month</p>
          </div>
        </div>

        <div className="h-64 p-8">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={efficiencyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="date" stroke="#666" tick={{ fill: '#fff' }} />
              <YAxis stroke="#666" tick={{ fill: '#fff' }} />
              <Tooltip content={<RechartCustomTooltip formatter={formatEfficiency} />} />
              <Line type="monotone" dataKey="efficiency" stroke="#6366f1" strokeWidth={2} dot={{ fill: '#6366f1' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="h-64 p-8">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={efficiencyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="date" stroke="#666" tick={{ fill: '#fff' }} />
              <YAxis stroke="#666" tick={{ fill: '#fff' }} domain={[0, 5]} tickFormatter={formatRating} />
              <Tooltip content={<RechartCustomTooltip formatter={formatRating} />} />
              <Bar dataKey="rating" fill="#6366f1" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </InsightCard>
  );
};

export default LearningEfficiency;
