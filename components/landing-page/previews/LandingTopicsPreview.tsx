'use client';

import { useMemo } from 'react';
import TopicTimeDistribution from '@/components/dashboard/TopicTimeDistribution';
import { useDemoData } from '@/lib/demo/DemoDataContext';
import TopicMicroCard from '@/components/topics/TopicMicroCard';
import { CustomTypography } from '@/components/ui';
import DemoInteractionLock from '@/components/demo/DemoInteractionLock';

type LandingTopicsPreviewProps = {
  isActive?: boolean;
  hasBeenActive?: boolean;
};

const LandingTopicsPreview = (_props: LandingTopicsPreviewProps) => {
  const demoData = useDemoData();
  const topics = useMemo(() => demoData?.topics ?? [], [demoData?.topics]);
  const metrics = demoData?.topicMetrics ?? {};
  const topicStudySeries = demoData?.topicStudySeries;
  const defaultRange = (demoData?.topicStudyDefaultRange ?? 'month') as 'week' | 'month' | 'year';

  const featuredTopics = useMemo(() => topics.slice(0, 4), [topics]);

  return (
    <div className="flex h-full flex-col gap-5">
      <div className="rounded-2xl border border-white/10 bg-black/40 p-3 sm:p-4 shadow-inner">
        <TopicTimeDistribution
          demoTopics={topics}
          defaultRange={defaultRange}
          {...(topicStudySeries ? { demoSeriesByTopicAndRange: topicStudySeries } : {})}
        />
      </div>

      <div className="space-y-3">
        <div>
          <CustomTypography variant="h6" sx={{ fontWeight: 600 }}>
            Topics you’ll explore
          </CustomTypography>
          <p className="text-sm text-white/60">Preview focus areas before you join.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {featuredTopics.map((topic, index) => {
            const topicId = topic.topic_id ?? topic.id ?? '';
            return (
              <DemoInteractionLock key={topicId || `topic-${index}`} className="w-full">
                <TopicMicroCard
                  topic={topic}
                  metrics={metrics[topicId]}
                  onSelect={() => { }}
                  onStartSession={() => { }}
                  onEdit={() => { }}
                  onDelete={() => { }}
                />
              </DemoInteractionLock>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default LandingTopicsPreview;
