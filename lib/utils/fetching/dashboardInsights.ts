import type { SupabaseClient } from "@supabase/supabase-js";
import { createBrowserSupabase } from "@/lib/supabase/browser";

const supabase = createBrowserSupabase();

export interface StudyStatsResult {
  daysFocused: number;
  daysInMonth: number;
  avgHours: number;
  totalHours: number;
  bestDay: { date: string; seconds: number } | null;
  bestWeek: { week: string | null; seconds: number };
  bestStreak: number;
  weekSeconds: number;
  weekFocusAvg: number;
  topTopicWeek: string | null;
  topTopicAllTime: string | null;
  weekdayTotals: number[];
  weekdayCounts: number[];
  hourlyTotals: number[];
  hourlyCounts: number[];
  avgDailyHours: number;
  avgSessionHours: number;
  monthTopTopic?: string | null;
  monthTotalSeconds?: number;
  monthSessionCount?: number;
  monthActiveDays?: number;
  monthAvgSessionSeconds?: number;
  monthFocusQuality?: number | null;
  monthBestDay?: { date: string; seconds: number } | null;
}

export interface DashboardInsights {
  studyStats: StudyStatsResult | null;
  monthlySeries: { date: string; total_seconds: number }[];
  weeklyDistribution: { index: number; total_seconds: number }[];
  hourlyProductivity: { hour: number; studyHours: number; effectiveHours: number }[];
  hourlyFocus: { hour: number; avgFocusRatio: number; avgFocusHours: number }[];
  efficiencyMetrics: {
    avgPausedMinutes: number;
    avgPauseCount: number;
    totalPausedMinutes: number;
    avgBreakMinutes: number;
    interruptedCount: number;
    completedCount: number;
  };
  addedTime: {
    pie: { name: string; value: number }[];
    histogram: { day: number; minutes: number }[];
    avgAddedMinutes: number;
    avgAddedMinutesWhenAdded: number;
  };
  topicDistribution: { name: string; studyTime: number; sessions: number }[];
  goalsSummary: {
    total: number;
    active: number;
    completed: number;
    archived: number;
  };
  aiUsage:
    | {
        message_count: number;
        conversation_count: number;
        flashcard_count: number;
        insight_count: number;
        last_insight_at: string | null;
      }
    | null;
}

type GenericSupabaseClient = SupabaseClient<any, any, any>;

export const fetchDashboardInsights = async (
  userId: string,
  referenceDate: Date,
  client: GenericSupabaseClient = supabase,
): Promise<DashboardInsights | null> => {
  if (!userId) return null;
  const timezone =
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC"
      : "UTC";
  const reference = referenceDate?.toISOString?.() ?? new Date().toISOString();

  const { data, error } = await client.rpc("get_dashboard_insights", {
    p_user_id: userId,
    p_reference: reference,
    p_timezone: timezone,
  });

  if (error) {
    throw error;
  }

  if (!data) return null;
  return data as DashboardInsights;
};
