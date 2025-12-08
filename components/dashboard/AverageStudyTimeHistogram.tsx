"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { TooltipProps } from "recharts";
import { IconArrowRight } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import CustomTooltip from "../CustomTooltip";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { ChartTooltipSurface, CustomBox, CustomButton, CustomSkeleton, CustomTypography } from "@/components/ui";

type StudySessionRecord = {
  start_time: string;
  total_seconds: number | null;
};

type AverageDataPoint = {
  name: string;
  average: number;
};

const HistogramTooltip: React.FC<TooltipProps<number, string>> = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const datum = payload[0];
  const label = typeof datum?.payload?.name === "string" ? datum.payload.name : datum?.name ?? "";
  const rawValue = datum?.value ?? 0;
  const minutes = typeof rawValue === "number" ? rawValue : Number(rawValue) || 0;

  return (
    <ChartTooltipSurface className="min-w-[140px]">
      <div className="text-[11px] uppercase tracking-wide text-white/60">{label}</div>
      <div className="mt-1 text-base font-semibold text-white">{minutes} minutes</div>
      <div className="mt-0.5 text-[11px] text-white/60">Average</div>
    </ChartTooltipSurface>
  );
};

const supabase = createBrowserSupabase();

const AverageStudyTimeHistogram: React.FC = () => {
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<AverageDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWeek, setShowWeek] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    try {
      const { data: sessions, error } = await supabase
        .from("study_sessions")
        .select("start_time,total_seconds")
        .eq("user_id", user.id);

      if (error) throw error;

      const processData = (sessionsData: StudySessionRecord[] | null) => {
        if (!sessionsData || sessionsData.length === 0) {
          return [];
        }

        const dayMap = new Map<number, { total: number; count: number }>();
        const weekMap = new Map<number, { total: number; count: number }>();

        sessionsData.forEach((session) => {
          const date = new Date(session.start_time);
          const dayOfWeek = date.getDay();
          const hourOfDay = date.getHours();
          const seconds = session.total_seconds ?? 0;

          if (!dayMap.has(dayOfWeek)) {
            dayMap.set(dayOfWeek, { total: 0, count: 0 });
          }
          const dayData = dayMap.get(dayOfWeek)!;
          dayData.total += seconds;
          dayData.count += 1;

          if (!weekMap.has(hourOfDay)) {
            weekMap.set(hourOfDay, { total: 0, count: 0 });
          }
          const hourData = weekMap.get(hourOfDay)!;
          hourData.total += seconds;
          hourData.count += 1;
        });

        const formatData = (map: Map<number, { total: number; count: number }>, labels: string[]) => {
          const result: AverageDataPoint[] = [];
          for (let i = 0; i < labels.length; i += 1) {
            const stats = map.get(i);
            const label = labels[i] ?? "";
            result.push({
              name: label,
              average: stats ? Math.round(stats.total / stats.count / 60) : 0,
            });
          }
          return result;
        };

        const hourLabels = Array.from({ length: 24 }, (_, i) => `${i}:00`);
        const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

        return showWeek ? formatData(weekMap, hourLabels) : formatData(dayMap, dayLabels);
      };

      const sessionRows = Array.isArray(sessions)
        ? (sessions as StudySessionRecord[])
        : null;
      const processedData = processData(sessionRows);
      setData(processedData);
    } catch (error) {
      console.error("Error fetching study data:", error);
    } finally {
      setLoading(false);
    }
  }, [user, showWeek]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handleAnalyticsClick = () => {
    router.push("/dashboard#study-stats");
  };

  return (
    <CustomBox bordered sx={{ p: { xs: 3, md: 4 } }}>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4">
        <CustomTypography variant="h5" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {showWeek ? "Average Study Time by Hour" : "Average Study Time by Day"}
          <CustomTooltip
            content={`Average minutes studied grouped by ${showWeek ? "hour of the day" : "day of the week"}. Helps reveal when you study most.`}
            icon
          />
        </CustomTypography>

        <div className="flex flex-wrap gap-2">
          <CustomButton
            variant="outlined"
            onClick={() => setShowWeek((prev) => !prev)}
            sx={{
              color: "text.primary",
              borderColor: "divider",
              "&:hover": {
                borderColor: "primary.main",
                color: "primary.main",
              },
            }}
          >
            <span className="text-xs font-semibold uppercase tracking-wide">
              {showWeek ? "Show by Day" : "Show by Hour"}
            </span>
          </CustomButton>
          <CustomButton
            variant="outlined"
            onClick={handleAnalyticsClick}
            endIcon={<IconArrowRight size={16} />}
            sx={{
              color: "text.primary",
              borderColor: "divider",
              "&:hover": {
                borderColor: "primary.main",
                color: "primary.main",
              },
            }}
          >
            <span className="text-xs font-semibold uppercase tracking-wide">Advanced Analytics</span>
          </CustomButton>
        </div>
      </div>
      <div className="h-[200px] sm:h-[250px] md:h-[300px]">
        {loading ? (
          <CustomSkeleton sx={{ width: "100%", height: "100%", borderRadius: 2 }} />
        ) : data.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center gap-2">
            <p className="text-sm text-white/80">
              No study sessions yet. Start a session to view your study-time patterns.
            </p>
            <Link
              href="/sessions"
              className="text-pink transition-colors hover:text-white"
            >
              Start a session
            </Link>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, bottom: 0 }} data-testid="study-bar-chart">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.5} />
              <XAxis
                dataKey="name"
                stroke="var(--color-text-tertiary)"
                tick={{
                  fill: "var(--color-text-tertiary)",
                  fontSize: 8,
                }}
                interval={showWeek ? 2 : 0}
                height={showWeek ? 60 : 30}
              />
              <YAxis
                stroke="var(--color-text-tertiary)"
                tick={{
                  fill: "var(--color-text-tertiary)",
                  fontSize: 10,
                }}
              />
              <Tooltip content={<HistogramTooltip />} />
              <Bar dataKey="average" fill="var(--color-pink)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </CustomBox>
  );
};

export default AverageStudyTimeHistogram;
