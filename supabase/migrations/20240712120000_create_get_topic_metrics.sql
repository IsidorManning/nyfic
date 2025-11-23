create or replace function public.get_topic_metrics(p_topic_ids uuid[])
returns table (
  topic_id uuid,
  total_seconds bigint,
  week_seconds bigint,
  month_seconds bigint,
  session_count bigint,
  week_session_count bigint,
  month_session_count bigint,
  streak_days integer,
  last_session_at timestamptz,
  goal_progress numeric
)
language sql
stable
security definer
set search_path = public
as $$
with topic_list as (
  select unnest(p_topic_ids) as topic_id
),
sessions as (
  select
    s.topic_id,
    coalesce(s.total_seconds, 0) as total_seconds,
    s.start_time,
    s.end_time,
    s.created_at,
    s.start_time::date as session_date
  from public.study_sessions s
  where s.user_id = auth.uid()
    and s.deleted_at is null
    and s.topic_id is not null
    and s.topic_id = any(p_topic_ids)
),
base_agg as (
  select
    topic_id,
    coalesce(sum(total_seconds), 0)::bigint as total_seconds,
    coalesce(
      sum(
        case
          when start_time >= (now() - interval '7 days') then total_seconds
          else 0
        end
      ),
      0
    )::bigint as week_seconds,
    coalesce(
      sum(
        case
          when start_time >= date_trunc('month', now()) then total_seconds
          else 0
        end
      ),
      0
    )::bigint as month_seconds,
    count(*)::bigint as session_count,
    count(*) filter (
      where start_time >= (now() - interval '7 days')
    )::bigint as week_session_count,
    count(*) filter (
      where start_time >= date_trunc('month', now())
    )::bigint as month_session_count,
    max(end_time) as last_session_at
  from sessions
  group by topic_id
),
distinct_days as (
  select distinct
    topic_id,
    session_date
  from sessions
  where session_date <= current_date
),
streaks as (
  select
    topic_id,
    count(*)::integer as streak_days
  from (
    select
      topic_id,
      session_date,
      session_date - (row_number() over (
        partition by topic_id
        order by session_date
      ))::int as grp
    from distinct_days
  ) t
  group by topic_id, grp
  having max(session_date) = current_date
),
final as (
  select
    tl.topic_id,
    coalesce(b.total_seconds, 0) as total_seconds,
    coalesce(b.week_seconds, 0) as week_seconds,
    coalesce(b.month_seconds, 0) as month_seconds,
    coalesce(b.session_count, 0) as session_count,
    coalesce(b.week_session_count, 0) as week_session_count,
    coalesce(b.month_session_count, 0) as month_session_count,
    coalesce(s.streak_days, 0) as streak_days,
    b.last_session_at as last_session_at,
    null::numeric as goal_progress
  from topic_list tl
  left join base_agg b on b.topic_id = tl.topic_id
  left join streaks s on s.topic_id = tl.topic_id
)
select * from final;
$$;

grant execute on function public.get_topic_metrics(uuid[]) to authenticated;
