import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { IconChartBar } from '@tabler/icons-react';
import InsightCard from './InsightCard';
import RechartCustomTooltip from './RechartCustomTooltip';

const QuizAnalytics = ({ attempts = [], sets = [] }) => {
  const data = useMemo(() => {
    if (!attempts.length) return [];
    const map = new Map();
    attempts.forEach((a) => {
      const title = sets.find((s) => s.id === a.set_id)?.title || `Set ${a.set_id}`;
      if (!map.has(title)) {
        map.set(title, { name: title, total: 0, count: 0 });
      }
      const entry = map.get(title);
      entry.total += a.score || 0;
      entry.count += 1;
    });
    return Array.from(map.values()).map((e) => ({
      name: e.name,
      score: e.count ? e.total / e.count : 0,
    }));
  }, [attempts, sets]);

  if (!data.length) return null;

  const formatScore = (v) => `${v.toFixed(2)}%`;

  return (
    <InsightCard
      title="Quiz Scores"
      description="Average quiz score per flashcard set"
      icon={IconChartBar}
      dataExplanation={
        <div className="space-y-2">
          <p className="text-white/60 text-sm">
            Review which sets you have mastered and which may need more practice.
          </p>
        </div>
      }
    >
      <div className="h-[300px] p-8">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
            <XAxis dataKey="name" stroke="#666" />
            <YAxis stroke="#666" domain={[0, 100]} tickFormatter={formatScore} />
            <Tooltip content={<RechartCustomTooltip formatter={formatScore} />} />
            <Bar dataKey="score" name="Avg. Score" fill="#6366f1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </InsightCard>
  );
};

export default QuizAnalytics;