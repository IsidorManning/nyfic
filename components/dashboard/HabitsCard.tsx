"use client";
import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartTooltip,
  ResponsiveContainer,
} from "recharts";
import {
  CustomBox,
  CustomSkeleton,
  CustomStack,
  CustomTypography,
} from "@/components/ui";
import CustomToggle from "@/components/ui/CustomToggle";
import MetricSlotList from "@/components/dashboard/metrics/MetricSlotList";
import type {
  DashboardMetricSlotId,
  MetricSlotConfig,
} from "@/components/customization/dashboard/dashboardConfig";
import type {
  DashboardMetricKey,
  DashboardMetricValues,
} from "@/components/dashboard/metrics/catalog";

const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const hourLabels = Array.from({ length: 24 }, (_, i) => `${i}:00`);

type HabitChartView = "hour" | "day";

interface ProductivityDemoStats {
  weekdayTotals?: number[];
  weekdayCounts?: number[];
  hourlyTotals?: number[];
  hourlyCounts?: number[];
  avgSessionHours?: number;
}

interface DailyStudyEntry {
  date?: string | number | Date;
  day?: string | number | Date;
  total_seconds?: number;
  totalSeconds?: number;
}

interface ChartPoint {
  name: string;
  average: number;
}

interface HabitsCardProps {
  stats?: ProductivityDemoStats | null;
  demoStats?: ProductivityDemoStats | null;
  loading?: boolean;
  metricSlots?: MetricSlotConfig[];
  metricValues?: DashboardMetricValues;
  metricLoading?: Partial<Record<DashboardMetricKey, boolean>>;
  isEditing?: boolean;
  selectedSlotId?: DashboardMetricSlotId | null;
  onSelectSlot?: (slotId: DashboardMetricSlotId) => void;
  onReorderSlots?: (activeId: DashboardMetricSlotId, overId: DashboardMetricSlotId) => void;
  dailyStudyData?: DailyStudyEntry[];
}

/**
 * Habits card that combines productivity widgets and hourly/day averages.
 */
const HabitsCard = ({
  stats: liveStats = null,
  loading = false,
  demoStats = null,
  metricSlots = [],
  metricValues = {},
  metricLoading = {},
  isEditing = false,
  selectedSlotId = null,
  onSelectSlot = () => undefined,
  onReorderSlots = () => undefined,
  dailyStudyData = [],
}: HabitsCardProps) => {
  const [view, setView] = useState<HabitChartView>("hour");
  const stats = liveStats ?? demoStats ?? null;
  const isLoading = loading && !liveStats;

  const fallbackDayData = useMemo<ChartPoint[] | null>(() => {
    if (!Array.isArray(dailyStudyData) || dailyStudyData.length === 0) return null;
    const totals = Array.from({ length: 7 }, () => 0);
    const counts = Array.from({ length: 7 }, () => 0);
    dailyStudyData.forEach((entry) => {
      const date = new Date(entry.date ?? entry?.day ?? Date.now());
      if (Number.isNaN(date.getTime())) return;
      const dow = date.getDay();
      totals[dow] = (totals[dow] ?? 0) + Number(entry.total_seconds ?? entry.totalSeconds ?? 0);
      counts[dow] = (counts[dow] ?? 0) + 1;
    });
    return dayLabels.map((label, idx) => {
      const total = totals[idx] ?? 0;
      const dayCount = counts[idx] ?? 0;
      const avgMinutes = dayCount ? Math.round((total / dayCount) / 60) : 0;
      return { name: label, average: avgMinutes };
    });
  }, [dailyStudyData]);

  const buildChartData = useMemo<ChartPoint[]>(() => {
    const labels = view === "hour" ? hourLabels : dayLabels;
    const totals = view === "hour" ? stats?.hourlyTotals : stats?.weekdayTotals;
    const counts = view === "hour" ? stats?.hourlyCounts : stats?.weekdayCounts;
    if (totals && totals.length) {
      return labels.map((label, idx) => {
        const total = totals[idx] ?? 0;
        const count = counts?.[idx] ?? (total > 0 ? 1 : 0);
        const avgMinutes = count ? Math.round((total / count) / 60) : 0;
        return { name: label, average: avgMinutes };
      });
    }
    if (view === "day" && fallbackDayData) {
      return fallbackDayData;
    }
    return labels.map((name) => ({ name, average: 0 }));
  }, [stats, view, fallbackDayData]);

  useEffect(() => {
    if (view === "hour") {
      const hasHourlyData = stats?.hourlyTotals?.some((value) => (value ?? 0) > 0);
      if (!hasHourlyData && fallbackDayData?.some((point) => point.average > 0)) {
        setView("day");
      }
    }
  }, [stats, fallbackDayData, view]);

  const chartEmptyState =
    !isLoading && buildChartData.every((point) => point.average === 0);

  return (
    <CustomBox bordered sx={{ p: { xs: 3, md: 4 } }} className="mt-4 mb-8">
      <CustomStack spacing={4}>
        <div>
          <CustomTypography variant="h5" sx={{ fontWeight: 600 }}>
            Habits
          </CustomTypography>
          <CustomTypography variant="body2" color="text.secondary">
            Understand when you work best so you can schedule smarter.
          </CustomTypography>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="flex-1 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <CustomTypography
              variant="overline"
              sx={{ letterSpacing: 4, color: "text.secondary" }}
            >
              Focus anchors
            </CustomTypography>
            <div className="mt-3">
              <MetricSlotList
                slots={metricSlots}
                metricValues={metricValues}
                metricLoading={metricLoading}
                isEditing={isEditing}
                selectedSlotId={selectedSlotId}
                onSelectSlot={onSelectSlot}
                onReorder={onReorderSlots}
                variant="summary"
                orientation="horizontal"
              />
            </div>
          </div>

          <div className="flex-1 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CustomTypography variant="overline" sx={{ letterSpacing: 4, color: "text.secondary" }}>
                  Average study time
                </CustomTypography>
                <CustomTypography variant="body2" color="text.secondary">
                  Toggle between day-of-week and hour-of-day.
                </CustomTypography>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs ${view === "day" ? "text-white" : "text-white/60"}`}>Day</span>
                <CustomToggle
                  checked={view === "hour"}
                  onChange={(_event: React.SyntheticEvent, checked: boolean) => setView(checked ? "hour" : "day")}
                  inputProps={{ "aria-label": "Toggle habit chart granularity" }}
                />
                <span className={`text-xs ${view === "hour" ? "text-white" : "text-white/60"}`}>Hour</span>
              </div>
            </div>
            <div className="mt-4 h-56">
              {isLoading ? (
                <CustomSkeleton sx={{ width: "100%", height: "100%", borderRadius: 2 }} />
              ) : chartEmptyState ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-sm text-white/70">
                  Log your next session to reveal habit patterns.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={buildChartData} margin={{ top: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.4} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: 'var(--color-text-tertiary)', fontSize: 10 }}
                      stroke="var(--color-text-tertiary)"
                      interval={view === "hour" ? 2 : 0}
                    />
                    <YAxis
                      tick={{ fill: 'var(--color-text-tertiary)', fontSize: 11 }}
                      stroke="var(--color-text-tertiary)"
                      width={35}
                    />
                    <RechartTooltip
                      contentStyle={{
                        backgroundColor: 'var(--color-bg-secondary)',
                        border: '1px solid var(--color-border)',
                        borderRadius: 8,
                        color: 'var(--color-text-primary)',
                      }}
                      formatter={(value: number | string) => [`${value} min`, 'Average']}
                    />
                    <Bar dataKey="average" fill="var(--color-pink)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </CustomStack>
    </CustomBox>
  );
};

export default HabitsCard;
