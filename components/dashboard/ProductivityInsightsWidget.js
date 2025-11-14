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
import { fetchStudyStats } from "@/lib/utils/fetching/analyticsFetchers";
import CustomTooltip from "../CustomTooltip";
import { formatHoursMinutes } from "@/lib/utils/time";
import {
  CustomBox,
  CustomSkeleton,
  CustomStack,
  CustomTypography,
} from "@/components/ui";
import CustomToggle from "@/components/ui/CustomToggle";

const dayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const hourLabels = Array.from({ length: 24 }, (_, i) => `${i}:00`);

/**
 * @typedef {Object} ProductivityDemoStats
 * @property {number[]} weekdayTotals
 * @property {number[]} [weekdayCounts]
 * @property {number[]} hourlyTotals
 * @property {number[]} [hourlyCounts]
 * @property {number} avgSessionHours
 */

/**
 * @typedef {Object} ProductivityInsightsProps
 * @property {string | null} [userId]
 * @property {Date | string | null} [currentDate]
 * @property {ProductivityDemoStats | null} [demoStats]
 */

/**
 * Habits card that combines productivity widgets and hourly/day averages.
 * @param {ProductivityInsightsProps} props
 */
const HabitsCard = ({ userId = null, currentDate = null, demoStats = null }) => {
  const [stats, setStats] = useState(() => demoStats ?? null);
  const [loading, setLoading] = useState(() => !demoStats);
  const [view, setView] = useState("hour");

  useEffect(() => {
    if (!demoStats) return;
    setStats(demoStats);
    setLoading(false);
  }, [demoStats]);

  useEffect(() => {
    if (!userId || !currentDate) return;
    let isMounted = true;
    setLoading(true);
    const load = async () => {
      try {
        const data = await fetchStudyStats(userId, currentDate);
        if (!isMounted) return;
        setStats(data);
      } catch (error) {
        if (!isMounted) return;
        console.error("Failed to fetch productivity insights:", error);
        setStats(null);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [userId, currentDate]);

  const mostProductiveIdx = stats?.weekdayTotals?.length
    ? stats.weekdayTotals.indexOf(Math.max(...stats.weekdayTotals))
    : -1;
  const mostProductiveDay =
    mostProductiveIdx >= 0 ? dayNames[mostProductiveIdx] : "N/A";

  const peakHourIdx = stats?.hourlyTotals?.length
    ? stats.hourlyTotals.indexOf(Math.max(...stats.hourlyTotals))
    : -1;
  const peakHour = peakHourIdx >= 0 ? `${peakHourIdx}:00` : "N/A";

  const avgSession = stats?.avgSessionHours ?? 0;

  const buildChartData = useMemo(() => {
    if (!stats) return [];
    const totals = view === "hour" ? stats.hourlyTotals : stats.weekdayTotals;
    const counts = view === "hour" ? stats.hourlyCounts : stats.weekdayCounts;
    const labels = view === "hour" ? hourLabels : dayLabels;
    if (!totals) return labels.map((name) => ({ name, average: 0 }));

    return labels.map((label, idx) => {
      const total = totals[idx] ?? 0;
      const count = counts?.[idx] ?? (total > 0 ? 1 : 0);
      const avgMinutes = count ? Math.round((total / count) / 60) : 0;
      return { name: label, average: avgMinutes };
    });
  }, [stats, view]);

  const chartEmptyState =
    !loading && (!stats || buildChartData.every((point) => point.average === 0));

  const metrics = [
    {
      label: "Most productive day",
      value: mostProductiveDay,
      tooltip: "The weekday with the highest total focus time.",
    },
    {
      label: "Peak study hour",
      value: peakHour,
      tooltip: "Hour when you usually record the most progress.",
    },
    {
      label: "Avg session length",
      value: avgSession ? formatHoursMinutes(avgSession) : "N/A",
      tooltip: "Average duration of your logged sessions.",
    },
  ];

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
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {metrics.map((metric) => (
                <div key={metric.label} className="rounded-2xl border border-white/5 bg-black/20 p-3">
                  <div className="flex items-center gap-1 text-[11px] uppercase tracking-[0.25em] text-white/60">
                    <span>{metric.label}</span>
                    <CustomTooltip content={metric.tooltip} icon />
                  </div>
                  {loading ? (
                    <CustomSkeleton sx={{ mt: 2, width: "80%", height: 24 }} />
                  ) : (
                    <p className="mt-2 text-xl font-semibold text-white">{metric.value}</p>
                  )}
                </div>
              ))}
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
                  onChange={(_, checked) => setView(checked ? "hour" : "day")}
                  inputProps={{ "aria-label": "Toggle habit chart granularity" }}
                />
                <span className={`text-xs ${view === "hour" ? "text-white" : "text-white/60"}`}>Hour</span>
              </div>
            </div>
            <div className="mt-4 h-56">
              {loading ? (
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
                      formatter={(value) => [`${value} min`, 'Average']}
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
