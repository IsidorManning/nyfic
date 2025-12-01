import { createServerSupabase } from "@/lib/supabase/server";
import type { DashboardInsights } from "@/lib/utils/fetching/dashboardInsights";
import {
  type PersistedSurfaceMap,
  type QuickStartHydration,
  type QuickStartSeed,
  type UserSettingsHydration,
} from "@/lib/types/dashboard";
import {
  normalizeOnboardingRow,
  type NormalizedOnboardingProgress,
} from "@/lib/types/onboarding";

export type DashboardDataPayload = {
  totalStudyTime: number;
  totalSessions: number;
  totalTopics: number;
  studyData: Array<{ date: string; total_seconds: number }>;
  todayStudyTime: number;
  currentStreak: number;
  longestStreak: number;
  streakHistory: any[];
  freezeSummary: any;
  plan: string;
  quickStartSeed: QuickStartSeed | null;
};

export const loadDashboardData = async () => {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      user: null,
      dashboard: null,
      insights: null,
      userSettings: null,
      customizations: {},
      quickStart: { presets: [], autoStart: true } as QuickStartHydration,
      onboarding: null,
    };
  }

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

  const [
    metricsRes,
    insightsRes,
    userSettingsRes,
    customizationsRes,
    presetsRes,
    onboardingRes,
  ] = await Promise.all([
    supabase.rpc("get_dashboard_metrics", { p_timezone: timezone }),
    supabase.rpc("get_dashboard_insights", { p_timezone: timezone }),
    supabase
      .from("user_settings")
      .select("user_id, badges, quick_start_autostart, calendar_mode_preference")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("user_customizations")
      .select("surface_id, widget_values, block_values")
      .eq("user_id", user.id),
    supabase
      .from("study_presets")
      .select("*")
      .eq("user_id", user.id)
      .order("favorite_rank", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true }),
    supabase.from("user_onboarding").select("*").eq("user_id", user.id).maybeSingle(),
  ]);

  const metricsRow = Array.isArray(metricsRes.data)
    ? metricsRes.data[0]
    : metricsRes.data;

  const dashboard: DashboardDataPayload | null = metricsRow
    ? {
        totalStudyTime: Number(metricsRow.total_study_seconds ?? 0),
        totalSessions: Number(metricsRow.total_sessions ?? 0),
        totalTopics: Number(metricsRow.total_topics ?? 0),
        studyData: Array.isArray(metricsRow.study_days)
          ? metricsRow.study_days.map((entry: any) => ({
              date: entry.date,
              total_seconds: Number(entry.total_seconds ?? 0),
            }))
          : [],
        todayStudyTime: Number(metricsRow.today_seconds ?? 0),
        currentStreak: Number(metricsRow.streak?.currentStreak ?? 0),
        longestStreak: Number(metricsRow.streak?.longestStreak ?? 0),
        streakHistory: metricsRow.streak?.streakHistory ?? [],
        freezeSummary: metricsRow.streak?.freezeSummary ?? null,
        plan: metricsRow.plan ?? "free",
        quickStartSeed: (metricsRow.quick_start_seed as QuickStartSeed) ?? null,
      }
    : null;

  const insights = (insightsRes.data as DashboardInsights | null) ?? null;
  const userSettings: UserSettingsHydration | null = userSettingsRes.data
    ? {
        user_id: userSettingsRes.data.user_id,
        badges: Array.isArray(userSettingsRes.data.badges)
          ? userSettingsRes.data.badges
          : [],
        quick_start_autostart:
          (userSettingsRes.data.quick_start_autostart as boolean | null | undefined) ?? null,
        calendar_mode_preference:
          (userSettingsRes.data.calendar_mode_preference as "month" | "year" | null | undefined) ?? null,
      }
    : null;
  const customizations: PersistedSurfaceMap = {};
  (customizationsRes.data ?? []).forEach((row: any) => {
    if (!row?.surface_id) return;
    customizations[row.surface_id] = {
      widgets: (row.widget_values as Record<string, any>) ?? {},
      blocks: (row.block_values as Record<string, any>) ?? {},
    };
  });
  const quickStart: QuickStartHydration = {
    presets: (presetsRes.data ?? []) as QuickStartHydration["presets"],
    autoStart: userSettings?.quick_start_autostart ?? true,
  };
  const onboarding: NormalizedOnboardingProgress | null = onboardingRes.data
    ? normalizeOnboardingRow(onboardingRes.data)
    : null;

  return {
    user,
    dashboard,
    insights,
    userSettings,
    customizations,
    quickStart,
    onboarding,
  };
};
