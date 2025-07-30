import React from 'react';
import { IconSparkles } from '@tabler/icons-react';
import InsightCard from './InsightCard';
import { useAIPanel } from '@/lib/AIPanelContext';
import Link from 'next/link';

const AIUsageAnalytics = ({ data }) => {
  const { open } = useAIPanel();
  const { message_count = 0, conversation_count = 0 } = data || {};
  const hasUsage = message_count > 0 || conversation_count > 0;
  const avgMessages = conversation_count
    ? message_count / conversation_count
    : 0;

  return (
    <InsightCard
      title="AI Usage"
      description="Overview of your interactions with the AI assistant"
      icon={IconSparkles}
      dataExplanation={
        <div className="space-y-2">
          <p className="text-white/60 text-sm">
            Tracks how many conversations and messages you have exchanged with the
            built-in AI helper. Useful to monitor how often you rely on AI
            assistance.
          </p>
        </div>
      }
    >
      {hasUsage ? (
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-black-2 rounded-lg p-4 text-center">
            <h4 className="text-white text-sm mb-1">Conversations</h4>
            <p className="text-2xl font-bold text-white">{conversation_count}</p>
          </div>
          <div className="bg-black-2 rounded-lg p-4 text-center">
            <h4 className="text-white text-sm mb-1">Messages</h4>
            <p className="text-2xl font-bold text-white">{message_count}</p>
          </div>
          <div className="bg-black-2 rounded-lg p-4 text-center">
            <h4 className="text-white text-sm mb-1">Avg. Msgs / Conv.</h4>
            <p className="text-2xl font-bold text-white">
              {avgMessages.toFixed(2)}
            </p>
          </div>
        </div>
      ) : (
        <div className="text-white text-center py-4 space-y-2">
          <p>You haven&apos;t chatted with the AI mentor yet.</p>
          <Link
            href="#"
            onClick={(e) => {
              e.preventDefault();
              open();
            }}
            className="text-pink hover:underline"
          >
            Start a conversation
          </Link>
        </div>
      )}
    </InsightCard>
  );
};

export default AIUsageAnalytics;