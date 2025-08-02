import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { IconBookOpen } from '@tabler/icons-react';
import InsightCard from './InsightCard';
import RechartCustomTooltip from './RechartCustomTooltip';

const FlashcardOverview = ({ sets = [], flashcards = [] }) => {
  const data = useMemo(() => {
    if (!sets.length) return [];
    return sets.map((s) => ({
      name: s.title,
      count: flashcards.filter((f) => f.set_id === s.id).length,
    }));
  }, [sets, flashcards]);

  if (!data.length) return null;

  const formatCount = (v) => `${v} cards`;

  return (
    <InsightCard
      title="Flashcard Sets"
      description="Number of flashcards in each set"
      icon={IconBookOpen}
      dataExplanation={
        <div className="space-y-2">
          <p className="text-white/60 text-sm">
            Helps you see which topics have the most flashcards prepared.
          </p>
        </div>
      }
    >
      <div className="h-[300px] p-8">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
            <XAxis dataKey="name" stroke="#666" />
            <YAxis stroke="#666" allowDecimals={false} />
            <Tooltip content={<RechartCustomTooltip formatter={formatCount} />} />
            <Bar dataKey="count" name="Cards" fill="#CEABB1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </InsightCard>
  );
};

export default FlashcardOverview;