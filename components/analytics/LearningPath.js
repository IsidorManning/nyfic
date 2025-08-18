import React from 'react';
import { IconBook, IconCheck, IconClock, IconTarget, IconTrophy, IconBrain } from '@tabler/icons-react';
import { motion } from 'framer-motion';
import InsightCard from './InsightCard';
import { formatDate } from '@/lib/utils/time';

const LearningPath = ({ data }) => {
  // Group topics by status
  const inProgressTopics = data.filter(topic => topic.status === 'in_progress' || topic.status === 'reviewing');
  const plannedTopics = data.filter(topic => topic.status === 'not_started');
  const recentlyMasteredTopics = data.filter(topic => topic.isRecentlyMastered);

  const renderTopicGroup = (topics, title, IconComponent) => {
    if (topics.length === 0) return null;

    return (
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <IconComponent className="text-white w-6 h-6" />
          <h3 className="text-white font-semibold">{title}</h3>
        </div>
        <div className="space-y-6">
          {topics.map((topic, index) => (
            <motion.div
              key={topic.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="relative pl-16"
            >
              {/* Status indicator */}
              <div className="absolute left-0 w-16 h-16 flex items-center justify-center">
                <div className={`
                  w-8 h-8 rounded-full flex items-center justify-center
                  ${topic.status === 'mastered' ? 'bg-green-500' :
                    topic.status === 'in_progress' ? 'bg-blue-500' :
                      topic.status === 'reviewing' ? 'bg-purple-500' :
                        'bg-gray-500'}
                `}>
                  {topic.status === 'mastered' ? <IconCheck className="text-white" size={20} /> :
                    topic.status === 'in_progress' ? <IconClock className="text-white" size={20} /> :
                      topic.status === 'reviewing' ? <IconBrain className="text-white" size={20} /> :
                        <IconTarget className="text-white" size={20} />}
                </div>
              </div>

              {/* Topic content */}
              <div className="bg-black-2 rounded-lg p-4">
                <h4 className="text-white font-medium">{topic.name}</h4>
                <div className="mt-2 space-y-2">
                  <div className="flex items-center gap-2 text-white/60 text-sm">
                    <IconClock className="text-white/60" size={16} />
                    <span>Started: {formatDate(new Date(topic.startDate))}</span>
                  </div>
                  {topic.targetDate && (
                    <div className="flex items-center gap-2 text-white/60 text-sm">
                      <IconTarget className="text-white/60" size={16} />
                      <span>Target: {formatDate(new Date(topic.targetDate))}</span>
                    </div>
                  )}

                  {/* Progress bar */}
                  <div className="mt-2">
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${topic.progress}%` }}
                        transition={{ duration: 1, delay: index * 0.1 }}
                        className={`h-full ${topic.status === 'mastered' ? 'bg-green-500' :
                            topic.status === 'in_progress' ? 'bg-blue-500' :
                              topic.status === 'reviewing' ? 'bg-purple-500' :
                                'bg-gray-500'
                          }`}
                      />
                    </div>
                    <div className="text-right text-white/60 text-sm mt-1">
                      {topic.progress}%
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <InsightCard
      title="Learning Path"
      description="Track your current and upcoming learning journey"
      icon={IconBook}
      dataExplanation={
        <div className="space-y-4">
          <div>
            <h4 className="text-white font-semibold mb-2">Current Learning Path</h4>
            <p className="text-white/60 text-sm">
              Shows your active topics (in progress or reviewing), planned topics, and recently mastered topics (last 30 days).
              Historical topics are preserved in your topic list but not shown here to keep the focus on your current learning journey.
            </p>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Using the Plot</h4>
            <p className="text-white/60 text-sm">
              Status icons indicate your progress for each topic. Follow the
              progress bars to see which subjects are close to completion and
              which ones need more time.
            </p>
          </div>
        </div>
      }
    >
      <div className="space-y-8">
        {renderTopicGroup(inProgressTopics, "In Progress", IconClock)}
        {renderTopicGroup(plannedTopics, "Planned", IconTarget)}
        {renderTopicGroup(recentlyMasteredTopics, "Recently Mastered", IconTrophy)}

        {data.length === 0 && (
          <div className="text-center text-white/60 py-8">
            No active topics in your learning path. Add some topics to get started!
          </div>
        )}
      </div>
    </InsightCard>
  );
};

export default LearningPath; 