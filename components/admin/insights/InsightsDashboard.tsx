import type { ReactNode } from "react";

type DailyActivityRow = {
  day: string;
  total_sessions: number;
  dau: number;
  total_study_seconds: number;
  total_study_hours: number;
};

type SignupsDailyRow = {
  signup_date: string;
  new_users: number;
};

type SubscriptionsSummary = {
  paying_users: number;
  free_or_unknown_users: number;
  total_subscription_rows: number;
};

type TopicsSummary = {
  total_topics: number;
  users_with_topics: number;
  avg_topic_study_seconds: number;
};

type TopicsDailyRow = {
  day: string;
  topics_created: number;
};

type AiUsageSummary = {
  users_with_ai_usage: number;
  total_ai_messages_tracked: number;
  total_ai_conversations_tracked: number;
  total_flashcards_generated: number;
  total_insights_generated: number;
};

type AiMessagesDailyRow = {
  day: string;
  total_messages: number;
  users_with_messages: number;
};

type UsersSummary = {
  total_users: number;
  first_user_created_at: string | null;
  latest_user_created_at: string | null;
};

type OnboardingFunnel = {
  total_users_in_onboarding: number;
  users_created_topic: number;
  users_started_session: number;
  users_viewed_stats: number;
  users_completed_onboarding: number;
};

type TopUsersViewRow = {
  user_id: string;
  email: string | null;
  plan: string | null;
  subscription_status: string | null;
  sessions_30d: number;
  total_study_seconds_30d: number;
  total_study_hours_30d: number;
  last_session_at: string | null;
};

type TopUsersRpcRow = {
  user_id: string;
  email: string | null;
  plan: string | null;
  subscription_status: string | null;
  sessions_count: number;
  total_study_seconds: number;
  total_study_hours: number;
  last_session_at: string | null;
};

type UserStudySummaryRow = {
  user_id: string;
  sessions_30d: number;
  total_study_seconds_30d: number;
  total_study_hours_30d: number;
  last_session_at: string | null;
};

export type AdminInsightsData = {
  dailyActivity: DailyActivityRow[];
  activeUsers7d: number | null;
  activeUsers30d: number | null;
  usersSummary: UsersSummary | null;
  signupsDaily: SignupsDailyRow[];
  subscriptionsSummary: SubscriptionsSummary | null;
  topUsersView: TopUsersViewRow[];
  topicsSummary: TopicsSummary | null;
  topicsDaily: TopicsDailyRow[];
  aiUsageSummary: AiUsageSummary | null;
  aiMessagesDaily: AiMessagesDailyRow[];
  onboardingFunnel: OnboardingFunnel | null;
  userStudySummary: UserStudySummaryRow[];
  topUsersRpc: TopUsersRpcRow[];
  errors: Array<{ source: string; label: string; message: string }>;
};

const numberFormatter = new Intl.NumberFormat("en-US");
const decimalFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
});
const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});
const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const formatNumber = (value: number | null | undefined) =>
  typeof value === "number" ? numberFormatter.format(value) : "—";

const formatDecimal = (value: number | null | undefined) =>
  typeof value === "number" ? decimalFormatter.format(value) : "—";

const formatHours = (value: number | null | undefined) =>
  typeof value === "number" ? `${decimalFormatter.format(value)} h` : "—";

const formatSecondsToHours = (value: number | null | undefined) =>
  typeof value === "number" ? `${decimalFormatter.format(value / 3600)} h` : "—";

const formatDate = (value: string | null | undefined) =>
  value ? dateFormatter.format(new Date(value)) : "—";

const formatDateTime = (value: string | null | undefined) =>
  value ? dateTimeFormatter.format(new Date(value)) : "—";

type TableSectionProps<T> = {
  title: string;
  description?: string;
  columns: string[];
  rows: T[];
  limit?: number;
  emptyLabel?: string;
  getRowKey?: (row: T, index: number) => string | number;
  renderRow: (row: T, index: number) => Array<ReactNode>;
  footer?: ReactNode;
};

const TableSection = <T,>({
  title,
  description,
  columns,
  rows,
  limit,
  emptyLabel,
  getRowKey,
  renderRow,
  footer,
}: TableSectionProps<T>) => {
  const limitedRows = typeof limit === "number" ? rows.slice(0, limit) : rows;

  return (
    <div className="rounded-2xl border border-white/10 bg-[var(--surface-panel)] p-5 shadow-inner shadow-black/10">
      <div className="mb-4 space-y-1">
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        {description ? <p className="text-sm text-white/70">{description}</p> : null}
      </div>

      <div className="-mx-4 overflow-x-auto px-4">
        <table className="min-w-full text-left text-sm text-white">
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column}
                  className="whitespace-nowrap px-3 py-2 text-xs font-bold uppercase tracking-widest text-white/50"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {limitedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-3 py-6 text-center text-white/60"
                >
                  {emptyLabel ?? "No data available"}
                </td>
              </tr>
            ) : (
              limitedRows.map((row, index) => (
                <tr
                  key={
                    getRowKey
                      ? getRowKey(row, index)
                      : `${title}-${String(index)}`
                  }
                  className="border-t border-white/5 text-white/80 transition hover:bg-white/5"
                >
                  {renderRow(row, index).map((cell, cellIndex) => (
                    <td key={cellIndex} className="whitespace-nowrap px-3 py-2">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {footer ? <div className="mt-4 text-xs text-white/60">{footer}</div> : null}
    </div>
  );
};

const StatCard = ({
  label,
  value,
  description,
}: {
  label: string;
  value: ReactNode;
  description?: string;
}) => (
  <div className="rounded-2xl border border-white/10 bg-[var(--surface-raised)] p-4 shadow-[0_15px_35px_rgba(0,0,0,0.35)]">
    <p className="text-xs font-semibold uppercase tracking-widest text-white/60">
      {label}
    </p>
    <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
    {description ? (
      <p className="mt-1 text-sm text-white/70">{description}</p>
    ) : null}
  </div>
);

const SummaryStat = ({
  label,
  value,
  helper,
}: {
  label: string;
  value: ReactNode;
  helper?: string;
}) => (
  <div className="rounded-xl border border-white/5 bg-white/5 p-4">
    <p className="text-xs font-semibold uppercase tracking-widest text-white/50">
      {label}
    </p>
    <p className="mt-2 text-xl font-semibold text-white">{value}</p>
    {helper ? <p className="text-sm text-white/70">{helper}</p> : null}
  </div>
);

const formatPercent = (
  portion: number | null | undefined,
  total: number | null | undefined,
) => {
  if (
    portion === null ||
    portion === undefined ||
    total === null ||
    total === undefined ||
    total === 0
  ) {
    return "—";
  }
  return `${Math.round((portion / total) * 100)}%`;
};

const InsightsDashboard = ({ data }: { data: AdminInsightsData }) => {
  const latestActivity =
    data.dailyActivity[data.dailyActivity.length - 1] ?? null;
  const latestSignup = data.signupsDaily[data.signupsDaily.length - 1] ?? null;
  const latestAiMessages =
    data.aiMessagesDaily[data.aiMessagesDaily.length - 1] ?? null;
  const trailing30StudyHours = data.dailyActivity
    .slice(-30)
    .reduce(
      (sum, entry) => sum + (Number(entry.total_study_hours ?? 0) || 0),
      0,
    );
  const topicsSummary = data.topicsSummary;
  const aiUsageSummary = data.aiUsageSummary;
  const subscriptionsSummary = data.subscriptionsSummary;
  const funnel = data.onboardingFunnel;
  const funnelRows = funnel
    ? [
        {
          label: "Total in onboarding",
          value: funnel.total_users_in_onboarding,
        },
        { label: "Created topic", value: funnel.users_created_topic },
        { label: "Started session", value: funnel.users_started_session },
        { label: "Viewed stats", value: funnel.users_viewed_stats },
        { label: "Completed onboarding", value: funnel.users_completed_onboarding },
      ]
    : [];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-10">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-white/50">
          Nyfic Insights
        </p>
        <h1 className="text-3xl font-semibold text-white">
          Marketing & growth dashboard
        </h1>
        <p className="text-base text-white/70">
          Aggregations from Supabase metrics views highlight how Nyfic is performing
          across acquisition, activation, retention, and AI usage.
        </p>
      </div>

      {data.errors.length > 0 ? (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4 text-sm text-amber-100">
          <p className="font-semibold">
            {data.errors.length} data source{data.errors.length > 1 ? "s" : ""} failed
            to load:
          </p>
          <ul className="mt-2 space-y-1 text-amber-100/80">
            {data.errors.map((error) => (
              <li key={error.source}>
                <span className="font-semibold">{error.label}:</span>{" "}
                {error.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className="space-y-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-white">Engagement snapshot</h2>
          <p className="text-sm text-white/70">
            Latest values from {formatDate(latestActivity?.day)} and trailing 30 days of activity.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="DAU (latest day)"
            value={formatNumber(latestActivity?.dau)}
            description={`on ${formatDate(latestActivity?.day)}`}
          />
          <StatCard
            label="Sessions (latest day)"
            value={formatNumber(latestActivity?.total_sessions)}
            description="completed study sessions"
          />
          <StatCard
            label="Study hours (latest day)"
            value={formatHours(latestActivity?.total_study_hours)}
            description={`${formatNumber(latestActivity?.total_study_seconds ?? 0)} seconds`}
          />
          <StatCard
            label="Study hours · 30d"
            value={formatHours(trailing30StudyHours)}
            description="Sum of total hours over the last 30 days"
          />
          <StatCard
            label="Active users · 7d"
            value={formatNumber(data.activeUsers7d)}
            description="Unique users in the last 7 days"
          />
          <StatCard
            label="Active users · 30d"
            value={formatNumber(data.activeUsers30d)}
            description="Unique users in the last 30 days"
          />
          <StatCard
            label="Total users"
            value={formatNumber(data.usersSummary?.total_users)}
            description={`Latest signup: ${formatDate(data.usersSummary?.latest_user_created_at)}`}
          />
          <StatCard
            label="Signups (latest day)"
            value={formatNumber(latestSignup?.new_users)}
            description={`on ${formatDate(latestSignup?.signup_date)}`}
          />
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-white">Growth & monetization</h2>
          <p className="text-sm text-white/70">
            User mix, subscription split, and AI engagement signals that drive expansion.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Paying users"
            value={formatNumber(subscriptionsSummary?.paying_users)}
            description="Active non-free plans"
          />
          <StatCard
            label="Free or unknown users"
            value={formatNumber(subscriptionsSummary?.free_or_unknown_users)}
            description="Includes free tier and missing status"
          />
          <StatCard
            label="Users with AI usage"
            value={formatNumber(aiUsageSummary?.users_with_ai_usage)}
            description="Unique users touching AI surfaces"
          />
          <StatCard
            label="AI messages (latest day)"
            value={formatNumber(latestAiMessages?.total_messages)}
            description={`from ${formatNumber(latestAiMessages?.users_with_messages)} users`}
          />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <TableSection<DailyActivityRow>
          title="Daily activity (last 14 entries)"
          description="Aggregated from study sessions — shows sessions, DAU, and hours."
          columns={["Day", "Sessions", "DAU", "Study hours"]}
          rows={data.dailyActivity.slice(-14)}
          renderRow={(row) => [
            formatDate(row.day),
            formatNumber(row.total_sessions),
            formatNumber(row.dau),
            formatHours(row.total_study_hours),
          ]}
        />
        <TableSection<SignupsDailyRow>
          title="Signups per day (last 14 entries)"
          description="Pulled directly from auth.users via metrics_signups_daily."
          columns={["Day", "New users"]}
          rows={data.signupsDaily.slice(-14)}
          renderRow={(row) => [formatDate(row.signup_date), formatNumber(row.new_users)]}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-5 rounded-2xl border border-white/10 bg-[var(--surface-panel)] p-5">
          <div>
            <h3 className="text-lg font-semibold text-white">Topics snapshot</h3>
            <p className="text-sm text-white/70">
              Totals and per-day creation counts from topics metrics views.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SummaryStat
              label="Total topics"
              value={formatNumber(topicsSummary?.total_topics)}
              helper={`${formatNumber(topicsSummary?.users_with_topics)} creators`}
            />
            <SummaryStat
              label="Avg study time per topic"
              value={formatSecondsToHours(topicsSummary?.avg_topic_study_seconds)}
              helper="Average of total_study_time across topics"
            />
          </div>
          <TableSection<TopicsDailyRow>
            title="Topics created per day"
            columns={["Day", "Topics"]}
            rows={data.topicsDaily.slice(-14)}
            renderRow={(row) => [formatDate(row.day), formatNumber(row.topics_created)]}
            emptyLabel="No topics logged for this period"
          />
        </div>

        <div className="space-y-5 rounded-2xl border border-white/10 bg-[var(--surface-panel)] p-5">
          <div>
            <h3 className="text-lg font-semibold text-white">AI usage snapshot</h3>
            <p className="text-sm text-white/70">
              Summary of tracked conversations plus per-day message counts.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SummaryStat
              label="Total AI messages tracked"
              value={formatNumber(aiUsageSummary?.total_ai_messages_tracked)}
            />
            <SummaryStat
              label="AI conversations tracked"
              value={formatNumber(aiUsageSummary?.total_ai_conversations_tracked)}
            />
            <SummaryStat
              label="Flashcards generated"
              value={formatNumber(aiUsageSummary?.total_flashcards_generated)}
            />
            <SummaryStat
              label="Insights generated"
              value={formatNumber(aiUsageSummary?.total_insights_generated)}
            />
          </div>
          <TableSection<AiMessagesDailyRow>
            title="AI messages per day"
            columns={["Day", "Messages", "Users"]}
            rows={data.aiMessagesDaily.slice(-14)}
            renderRow={(row) => [
              formatDate(row.day),
              formatNumber(row.total_messages),
              formatNumber(row.users_with_messages),
            ]}
            emptyLabel="No AI messages yet"
          />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <TableSection<{ label: string; value: number }>
          title="Onboarding funnel"
          description="Counts pulled from metrics_onboarding_funnel — highlights drop-off through onboarding milestones."
          columns={["Step", "Users", "Conversion"]}
          rows={funnelRows}
          renderRow={(row) => [
            row.label,
            formatNumber(row.value),
            formatPercent(row.value, funnel?.total_users_in_onboarding),
          ]}
          emptyLabel="No onboarding data captured yet"
        />

        <div className="space-y-5 rounded-2xl border border-white/10 bg-[var(--surface-panel)] p-5">
          <div>
            <h3 className="text-lg font-semibold text-white">
              Subscription & retention signals
            </h3>
            <p className="text-sm text-white/70">
              Combine subscription split with power-user cohorts over the last 30 days.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SummaryStat
              label="Paying users"
              value={formatNumber(subscriptionsSummary?.paying_users)}
              helper={`${formatNumber(
                subscriptionsSummary?.total_subscription_rows,
              )} total subscription rows`}
            />
            <SummaryStat
              label="Free or unknown"
              value={formatNumber(subscriptionsSummary?.free_or_unknown_users)}
              helper="Users without an active paid plan"
            />
          </div>
          <TableSection<UserStudySummaryRow>
            title="Per-user study summary (top 10)"
            columns={["User ID", "Sessions", "Hours", "Last session"]}
            rows={data.userStudySummary}
            limit={10}
            getRowKey={(row) => row.user_id}
            renderRow={(row) => [
              row.user_id,
              formatNumber(row.sessions_30d),
              formatHours(row.total_study_hours_30d),
              formatDateTime(row.last_session_at),
            ]}
            footer="Ordered by total study time in the last 30 days via metrics_user_study_summary_30d."
          />
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <TableSection<TopUsersViewRow>
          title="Top users · metrics_top_users_30d"
          description="Direct view showing power users with the most study time in the last 30 days."
          columns={["User", "Plan", "Sessions", "Hours", "Last session"]}
          rows={data.topUsersView}
          limit={15}
          getRowKey={(row) => row.user_id}
          renderRow={(row) => [
            row.email ?? row.user_id,
            `${row.plan ?? "n/a"} (${row.subscription_status ?? "unknown"})`,
            formatNumber(row.sessions_30d),
            formatHours(row.total_study_hours_30d),
            formatDateTime(row.last_session_at),
          ]}
        />

        <TableSection<TopUsersRpcRow>
          title="Top users · get_top_users RPC"
          description="Parameterized RPC (30 days, limit 25) to confirm parity with the view and power other slices."
          columns={["User", "Plan", "Sessions", "Hours", "Last session"]}
          rows={data.topUsersRpc}
          limit={15}
          getRowKey={(row) => row.user_id}
          renderRow={(row) => [
            row.email ?? row.user_id,
            `${row.plan ?? "n/a"} (${row.subscription_status ?? "unknown"})`,
            formatNumber(row.sessions_count),
            formatHours(row.total_study_hours),
            formatDateTime(row.last_session_at),
          ]}
        />
      </section>
    </div>
  );
};

export default InsightsDashboard;
