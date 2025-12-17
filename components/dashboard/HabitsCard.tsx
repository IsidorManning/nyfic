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
import type { TooltipProps } from "recharts";
import {
  ChartTooltipSurface,
  CustomBox,
  CustomSkeleton,
  CustomStack,
  CustomTypography,
} from "@/components/ui";
import CustomToggle from "@/components/ui/CustomToggle";
import { createBrowserSupabase } from "@/lib/supabase/browser";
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
const supabase = createBrowserSupabase();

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

type SessionDurationSample = {
  start_time: string | Date;
  total_seconds: number | null;
};

const buildHourlyAveragesFromSessions = (
  sessions: SessionDurationSample[] | null,
): ChartPoint[] => {
  const buckets = Array.from({ length: 24 }, () => ({ total: 0, count: 0 }));

  (sessions ?? []).forEach((session) => {
    if (!session?.start_time) return;
    const date = new Date(session.start_time);
    if (Number.isNaN(date.getTime())) return;

    const hour = date.getHours();
    if (hour < 0 || hour > 23) return;

    const totalSeconds = Number(session.total_seconds ?? 0);
    if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return;
    if (!buckets[hour]) return;
    buckets[hour].total += totalSeconds;
    buckets[hour].count += 1;
  });

  return hourLabels.map((label, idx) => {
    const bucket = buckets[idx] ?? { total: 0, count: 0 }; // fallback makes it non-optional
    const avgMinutes = bucket.count ? Math.round(bucket.total / bucket.count / 60) : 0;
    return { name: label, average: avgMinutes };
  });
};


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
  userId?: string | null;
}

const HabitChartTooltip: React.FC<TooltipProps<number, string>> = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const datum = payload[0];
  const label = typeof datum?.payload?.name === "string" ? datum.payload.name : datum?.name ?? "";
  const rawValue = datum?.value ?? 0;
  const minutes = typeof rawValue === "number" ? rawValue : Number(rawValue) || 0;

  return (
    <ChartTooltipSurface className="min-w-[120px]">
      <div className="text-[11px] uppercase tracking-wide text-white/60">{label}</div>
      <div className="mt-1 text-base font-semibold text-white">{minutes} min</div>
      <div className="mt-0.5 text-[11px] text-white/60">Average</div>
    </ChartTooltipSurface>
  );
};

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
  userId = null,
}: HabitsCardProps) => {
  const [view, setView] = useState<HabitChartView>("hour");
  const stats = liveStats ?? demoStats ?? null;
  const isLoading = loading && !liveStats;
  const hasStudyActivity = useMemo(
    () =>
      Array.isArray(dailyStudyData) &&
      dailyStudyData.some(
        (entry) => Number(entry.total_seconds ?? entry.totalSeconds ?? 0) > 0,
      ),
    [dailyStudyData],
  );
  const [hourlyFallback, setHourlyFallback] = useState<ChartPoint[] | null>(null);
  const [hourlyFallbackLoading, setHourlyFallbackLoading] = useState(false);
  const [hourlyFallbackError, setHourlyFallbackError] = useState<string | null>(null);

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

  const hasStatsHourlySeries = useMemo(
    () =>
      Array.isArray(stats?.hourlyTotals) &&
      stats.hourlyTotals.some((value) => Number(value ?? 0) > 0),
    [stats?.hourlyTotals],
  );
  const hourlyChartData = useMemo<ChartPoint[]>(() => {
    if (hasStatsHourlySeries) {
      return hourLabels.map((label, idx) => {
        const total = stats?.hourlyTotals?.[idx] ?? 0;
        const count = stats?.hourlyCounts?.[idx] ?? (total > 0 ? 1 : 0);
        const avgMinutes = count ? Math.round((total / count) / 60) : 0;
        return { name: label, average: avgMinutes };
      });
    }
    if (hourlyFallback) {
      return hourlyFallback;
    }
    return hourLabels.map((name) => ({ name, average: 0 }));
  }, [hasStatsHourlySeries, stats?.hourlyTotals, stats?.hourlyCounts, hourlyFallback]);

  useEffect(() => {
    if (!userId || hasStatsHourlySeries || !hasStudyActivity) {
      setHourlyFallback(null);
      setHourlyFallbackError(null);
      setHourlyFallbackLoading(false);
      return;
    }

    let cancelled = false;
    const fetchHourlyFallback = async () => {
      setHourlyFallbackLoading(true);
      setHourlyFallbackError(null);
      try {
        const since = new Date();
        since.setDate(since.getDate() - 30);
        const { data, error } = await supabase
          .from("study_sessions")
          .select("start_time,total_seconds")
          .eq("user_id", userId)
          .gte("start_time", since.toISOString())
          .order("start_time", { ascending: false })
          .limit(500);
        if (error) throw error;
        const fallbackSeries = buildHourlyAveragesFromSessions(data ?? []);
        if (cancelled) return;
        const hasSeries = fallbackSeries.some((point) => point.average > 0);
        setHourlyFallback(hasSeries ? fallbackSeries : null);
      } catch (err) {
        if (cancelled) return;
        setHourlyFallback(null);
        setHourlyFallbackError("We couldn't load hourly data.");
        if (process.env.NODE_ENV !== "production") {
          console.error("Failed to load hourly fallback data", err);
        }
      } finally {
        if (!cancelled) setHourlyFallbackLoading(false);
      }
    };

    void fetchHourlyFallback();
    return () => {
      cancelled = true;
    };
  }, [userId, hasStatsHourlySeries, hasStudyActivity]);

  const dayChartData = useMemo<ChartPoint[]>(() => {
    if (Array.isArray(stats?.weekdayTotals) && stats.weekdayTotals.length) {
      return dayLabels.map((label, idx) => {
        const total = stats.weekdayTotals?.[idx] ?? 0;
        const count = stats.weekdayCounts?.[idx] ?? (total > 0 ? 1 : 0);
        const avgMinutes = count ? Math.round((total / count) / 60) : 0;
        return { name: label, average: avgMinutes };
      });
    }
    if (fallbackDayData) {
      return fallbackDayData;
    }
    return dayLabels.map((name) => ({ name, average: 0 }));
  }, [stats?.weekdayTotals, stats?.weekdayCounts, fallbackDayData]);

  const hasFallbackDaySeries = useMemo(
    () => fallbackDayData?.some((point) => point.average > 0) ?? false,
    [fallbackDayData],
  );
  const hasFallbackHourSeries = useMemo(
    () => hourlyFallback?.some((point) => point.average > 0) ?? false,
    [hourlyFallback],
  );

  const dayViewAvailable =
    (Array.isArray(stats?.weekdayTotals) &&
      stats.weekdayTotals.some((value) => (value ?? 0) > 0)) ||
    hasFallbackDaySeries;
  const hourViewAvailable = hasStatsHourlySeries || hasFallbackHourSeries;

  useEffect(() => {
    if (view === "hour" && !hourViewAvailable && dayViewAvailable) {
      setView("day");
    } else if (view === "day" && !dayViewAvailable && hourViewAvailable) {
      setView("hour");
    }
  }, [view, dayViewAvailable, hourViewAvailable]);

  const handleToggleChange = (_event: React.SyntheticEvent, checked: boolean) => {
    const nextView: HabitChartView = checked ? "hour" : "day";
    if (nextView === "hour" && !hourViewAvailable) return;
    if (nextView === "day" && !dayViewAvailable) return;
    setView(nextView);
  };

  const chartData = view === "hour" ? hourlyChartData : dayChartData;

  const chartIsLoading =
    isLoading || (view === "hour" && !hasStatsHourlySeries && hourlyFallbackLoading);
  const chartEmptyState =
    !chartIsLoading &&
    ((view === "hour" && !hourViewAvailable) ||
      (view === "day" && !dayViewAvailable));
  const toggleDisabled = !dayViewAvailable || !hourViewAvailable;
  const toggleHelperText =
    !dayViewAvailable && hourViewAvailable
      ? "Your day-of-week view will appear after you log across multiple days."
      : !hourViewAvailable && dayViewAvailable
        ? hourlyFallbackLoading
          ? "Collecting hour-by-hour data…"
          : hourlyFallbackError ??
          "Hour view unlocks once we detect consistent session time patterns."
        : null;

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
          <div className="flex-1 rounded-2xl border border-white/10 bg-white/[0.02] p-4 lg:basis-2/5 lg:flex-none">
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

          <div className="flex-1 rounded-2xl border border-white/10 bg-white/[0.02] p-4 lg:basis-3/5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CustomTypography variant="overline" sx={{ letterSpacing: 4, color: "text.secondary" }}>
                  Average study time
                </CustomTypography>
                <CustomTypography variant="body2" color="text.secondary">
                  Toggle between day-of-week and hour-of-day.
                </CustomTypography>
              </div>
              <div className="flex flex-col items-end gap-1 text-right">
                <div className="flex items-center gap-2">
                  <span className={`text-xs ${view === "day" ? "text-white" : "text-white/60"}`}>Day</span>
                  <CustomToggle
                    checked={view === "hour"}
                    onChange={handleToggleChange}
                    disabled={toggleDisabled}
                    inputProps={{ "aria-label": "Toggle habit chart granularity" }}
                  />
                  <span className={`text-xs ${view === "hour" ? "text-white" : "text-white/60"}`}>Hour</span>
                </div>
                {toggleDisabled && toggleHelperText ? (
                  <span className="text-[11px] text-white/60">{toggleHelperText}</span>
                ) : null}
              </div>
            </div>
            <div className="mt-4 h-56">
              {chartIsLoading ? (
                <CustomSkeleton sx={{ width: "100%", height: "100%", borderRadius: 2 }} />
              ) : chartEmptyState ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-sm text-white/70">
                  Log your next session to reveal habit patterns.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, bottom: 0 }}>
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
                    <RechartTooltip content={<HabitChartTooltip />} />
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
