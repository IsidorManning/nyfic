'use client';

import { useEffect, useMemo, useState } from 'react';
import MomentumDisplay from '@/components/dashboard/MomentumDisplay';
import StudyCalendar from '@/components/dashboard/StudyCalendar';
import { CustomBox } from '@/components/ui';
import { useSessionEngine } from '@/lib/timer/context/SessionEngineProvider';
import { useDemoData } from '@/lib/demo/DemoDataContext';
import {
  DASHBOARD_METRIC_KEYS,
  type DashboardMetricValues,
} from '@/components/dashboard/metrics/catalog';
import {
  DASHBOARD_METRIC_SLOT_TYPES,
  DASHBOARD_ZONE_IDS,
  resolveMetricSlots,
  type MetricSlotConfig,
} from '@/components/customization/dashboard/dashboardConfig';

const resolveCalendarSlots = (): MetricSlotConfig[] =>
  resolveMetricSlots()
    .filter(
      (slot) =>
        slot.zoneId === DASHBOARD_ZONE_IDS.calendar &&
        slot.slotType === DASHBOARD_METRIC_SLOT_TYPES.CALENDAR_SUMMARY,
    )
    .slice(0, 3);

type LandingDashboardPreviewProps = {
  isActive?: boolean;
  hasBeenActive?: boolean;
};

const LandingDashboardPreview = (_props: LandingDashboardPreviewProps) => {
  const demoData = useDemoData();
  const dashboardData = demoData?.dashboardData;
  const insights = demoData?.dashboardInsights;
  const { state, elapsedStudySeconds } = useSessionEngine();
  const [currentDate, setCurrentDate] = useState(() => {
    const latest = dashboardData?.studyData?.[dashboardData.studyData.length - 1]?.date;
    return latest ? new Date(latest) : new Date();
  });

  const summarySlots = useMemo(() => resolveCalendarSlots(), []);

  const metricValues = useMemo<DashboardMetricValues>(
    () => ({
      [DASHBOARD_METRIC_KEYS.MONTH_TOTAL_TIME]: insights?.studyStats?.monthTotalSeconds ?? 0,
      [DASHBOARD_METRIC_KEYS.MONTH_SESSION_COUNT]: insights?.studyStats?.monthSessionCount ?? 0,
      [DASHBOARD_METRIC_KEYS.MONTH_ACTIVE_DAYS]: insights?.studyStats?.monthActiveDays ?? 0,
      [DASHBOARD_METRIC_KEYS.MONTH_TOP_TOPIC]: insights?.studyStats?.monthTopTopic ?? 'Linear Algebra',
    }),
    [insights],
  );

  const studyData = dashboardData?.studyData ?? [];
  const latestDateKey = studyData.length ? studyData[studyData.length - 1]?.date ?? null : null;

  useEffect(() => {
    if (!latestDateKey) return;
    setCurrentDate(new Date(latestDateKey));
  }, [latestDateKey]);
  const activeSessionContribution = state.running && state.phase === 'study' ? elapsedStudySeconds : 0;
  const totalSecondsWithSession = (dashboardData?.totalStudyTime ?? 0) + activeSessionContribution;

  return (
    <div className="flex h-full flex-col gap-4">
      <CustomBox bordered sx={{ borderRadius: 3, p: { xs: 1.5, md: 2 } }}>
        <MomentumDisplay
          totalSeconds={totalSecondsWithSession}
        />
      </CustomBox>

      <CustomBox bordered sx={{ borderRadius: 3, p: { xs: 1.5, md: 2 } }}>
        <StudyCalendar
          dailyStudyData={studyData}
          currentDate={currentDate}
          setCurrentDate={setCurrentDate}
          summarySlots={summarySlots}
          metricValues={metricValues}
          onSummarySlotSelect={() => {}}
          onSummarySlotReorder={() => {}}
          selectedSlotId={null}
          isEditing={false}
          initialViewPreference="year"
          summaryMetricLoading={{}}
        />
      </CustomBox>
    </div>
  );
};

export default LandingDashboardPreview;
