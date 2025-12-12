import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import InsightsDashboard, {
  type AdminInsightsData,
} from "@/components/admin/insights/InsightsDashboard";

const ERROR_LABELS = {
  metrics_daily_activity: "Daily activity",
  metrics_active_users_7d: "7-day active users",
  metrics_active_users_30d: "30-day active users",
  metrics_users_summary: "Users summary",
  metrics_signups_daily: "Signups per day",
  metrics_subscriptions_summary: "Subscriptions summary",
  metrics_top_users_30d: "Top users view",
  metrics_topics_summary: "Topics summary",
  metrics_topics_daily: "Topics per day",
  metrics_ai_usage_summary: "AI usage summary",
  metrics_ai_messages_daily: "AI messages per day",
  metrics_onboarding_funnel: "Onboarding funnel",
  metrics_user_study_summary_30d: "User study summary (30d)",
  get_top_users: "RPC get_top_users",
} as const;

type ErrorKey = keyof typeof ERROR_LABELS;

const buildErrorEntry = (key: ErrorKey, error: { message: string } | null) =>
  error
    ? {
        source: key,
        label: ERROR_LABELS[key],
        message: error.message,
      }
    : null;

const NyficAdminInsightsPage = async () => {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleRow?.role !== "admin") {
    redirect("/dashboard");
  }

  const adminSupabase = createAdminSupabase();

  const [
    dailyActivityRes,
    activeUsers7dRes,
    activeUsers30dRes,
    usersSummaryRes,
    signupsDailyRes,
    subscriptionsSummaryRes,
    topUsersViewRes,
    topicsSummaryRes,
    topicsDailyRes,
    aiUsageSummaryRes,
    aiMessagesDailyRes,
    onboardingFunnelRes,
    userStudySummaryRes,
    topUsersRpcRes,
  ] = await Promise.all([
    adminSupabase
      .from("metrics_daily_activity")
      .select("*")
      .order("day", { ascending: true }),
    adminSupabase
      .from("metrics_active_users_7d")
      .select("active_users_7d")
      .maybeSingle(),
    adminSupabase
      .from("metrics_active_users_30d")
      .select("active_users_30d")
      .maybeSingle(),
    adminSupabase.from("metrics_users_summary").select("*").maybeSingle(),
    adminSupabase
      .from("metrics_signups_daily")
      .select("*")
      .order("signup_date", { ascending: true }),
    adminSupabase
      .from("metrics_subscriptions_summary")
      .select("*")
      .maybeSingle(),
    adminSupabase
      .from("metrics_top_users_30d")
      .select("*")
      .limit(25),
    adminSupabase.from("metrics_topics_summary").select("*").maybeSingle(),
    adminSupabase
      .from("metrics_topics_daily")
      .select("*")
      .order("day", { ascending: true }),
    adminSupabase
      .from("metrics_ai_usage_summary")
      .select("*")
      .maybeSingle(),
    adminSupabase
      .from("metrics_ai_messages_daily")
      .select("*")
      .order("day", { ascending: true }),
    adminSupabase
      .from("metrics_onboarding_funnel")
      .select("*")
      .maybeSingle(),
    adminSupabase
      .from("metrics_user_study_summary_30d")
      .select("*")
      .order("total_study_seconds_30d", { ascending: false })
      .limit(50),
    adminSupabase.rpc("get_top_users", { p_days: 30, p_limit: 25 }),
  ]);

  const errors = [
    buildErrorEntry("metrics_daily_activity", dailyActivityRes.error),
    buildErrorEntry("metrics_active_users_7d", activeUsers7dRes.error),
    buildErrorEntry("metrics_active_users_30d", activeUsers30dRes.error),
    buildErrorEntry("metrics_users_summary", usersSummaryRes.error),
    buildErrorEntry("metrics_signups_daily", signupsDailyRes.error),
    buildErrorEntry("metrics_subscriptions_summary", subscriptionsSummaryRes.error),
    buildErrorEntry("metrics_top_users_30d", topUsersViewRes.error),
    buildErrorEntry("metrics_topics_summary", topicsSummaryRes.error),
    buildErrorEntry("metrics_topics_daily", topicsDailyRes.error),
    buildErrorEntry("metrics_ai_usage_summary", aiUsageSummaryRes.error),
    buildErrorEntry("metrics_ai_messages_daily", aiMessagesDailyRes.error),
    buildErrorEntry("metrics_onboarding_funnel", onboardingFunnelRes.error),
    buildErrorEntry("metrics_user_study_summary_30d", userStudySummaryRes.error),
    buildErrorEntry("get_top_users", topUsersRpcRes.error),
  ].filter(Boolean) as AdminInsightsData["errors"];

  const insightsData: AdminInsightsData = {
    dailyActivity: dailyActivityRes.data ?? [],
    activeUsers7d: activeUsers7dRes.data?.active_users_7d ?? null,
    activeUsers30d: activeUsers30dRes.data?.active_users_30d ?? null,
    usersSummary: usersSummaryRes.data ?? null,
    signupsDaily: signupsDailyRes.data ?? [],
    subscriptionsSummary: subscriptionsSummaryRes.data ?? null,
    topUsersView: topUsersViewRes.data ?? [],
    topicsSummary: topicsSummaryRes.data ?? null,
    topicsDaily: topicsDailyRes.data ?? [],
    aiUsageSummary: aiUsageSummaryRes.data ?? null,
    aiMessagesDaily: aiMessagesDailyRes.data ?? [],
    onboardingFunnel: onboardingFunnelRes.data ?? null,
    userStudySummary: userStudySummaryRes.data ?? [],
    topUsersRpc: (topUsersRpcRes.data as AdminInsightsData["topUsersRpc"]) ?? [],
    errors,
  };

  return <InsightsDashboard data={insightsData} />;
};

export default NyficAdminInsightsPage;
