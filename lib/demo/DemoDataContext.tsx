'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { TopicRecord } from '@/lib/hooks/useTopics';
import type { TopicMetricsMap } from '@/lib/hooks/topics/useTopicMetrics';
import type { DashboardDataPayload } from '@/lib/server/dashboard/loadDashboardData';
import type { DashboardInsights } from '@/lib/utils/fetching/dashboardInsights';
import type {
  PersistedSurfaceMap,
  QuickStartHydration,
  UserSettingsHydration,
} from '@/lib/types/dashboard';
import type { NormalizedOnboardingProgress } from '@/lib/types/onboarding';

export type DemoFeatureToggles = {
  timer?: {
    allowFullscreen?: boolean;
    clampHeight?: boolean;
  };
  topics?: {
    allowCreation?: boolean;
  };
  dashboard?: {
    showQuickStartCard?: boolean;
    allowCustomization?: boolean;
    showQuickStartZone?: boolean;
    showQuickStartMetrics?: boolean;
    allowUnauthenticatedBlocks?: boolean;
  };
};

export type DemoDataConfig = {
  topics?: TopicRecord[];
  topicMetrics?: TopicMetricsMap;
  topicStudySeries?: Record<string, Record<string, { date: string; hours: number }[]>> & {
    __all?: Record<string, { date: string; hours: number }[]>;
  };
  topicStudyDefaultRange?: 'week' | 'month' | 'year';
  dashboardData?: DashboardDataPayload | null;
  dashboardInsights?: DashboardInsights | null;
  dashboardUserSettings?: UserSettingsHydration | null;
  dashboardCustomizations?: PersistedSurfaceMap | null;
  dashboardQuickStart?: QuickStartHydration | null;
  dashboardOnboarding?: NormalizedOnboardingProgress | null;
  dashboardCommunitySeconds?: number;
  features?: DemoFeatureToggles;
};

const DemoDataContext = createContext<DemoDataConfig | null>(null);

export const DemoDataProvider = ({
  value,
  children,
}: {
  value: DemoDataConfig;
  children: ReactNode;
}) => <DemoDataContext.Provider value={value}>{children}</DemoDataContext.Provider>;

export const useDemoData = () => useContext(DemoDataContext);

export default DemoDataContext;
