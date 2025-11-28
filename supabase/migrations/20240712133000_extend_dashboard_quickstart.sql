create or replace function public.get_dashboard_metrics(p_timezone text default 'UTC', p_user_id uuid default null)
returns table (
  total_study_seconds bigint,
  total_sessions bigint,
  total_topics bigint,
  today_seconds bigint,
  study_days jsonb,
  plan text,
  streak jsonb,
  quick_start_seed jsonb
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := coalesce(p_user_id, auth.uid());
  tz text := coalesce(p_timezone, 'UTC');
begin
  if v_user_id is null then
    return;
  end if;

  return query
  with session_data as (
    select
      s.start_time,
      s.start_time at time zone tz as local_start,
      coalesce(s.total_seconds, 0)::bigint as total_seconds,
      s.topic_id,
      s.topic_name
    from public.study_sessions s
    where s.user_id = v_user_id
      and s.deleted_at is null
      and s.start_time is not null
  ),
  daily as (
    select
      date_trunc('day', local_start)::date as day,
      coalesce(sum(s.total_seconds), 0)::bigint as total_seconds
    from session_data s
    group by date_trunc('day', local_start)
  ),
  study_days_json as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'date', to_char(day, 'YYYY-MM-DD'),
      'total_seconds', total_seconds
    ) order by day), '[]'::jsonb) as payload
    from daily
  ),
  totals as (
    select
      coalesce(sum(s.total_seconds), 0)::bigint as total_seconds,
      count(*)::bigint as total_sessions
    from session_data s
  ),
  today_key as (
    select coalesce(sum(total_seconds), 0)::bigint as today_seconds
    from daily
    where day = ((now() at time zone tz)::date)
  ),
  topic_count as (
    select count(*)::bigint as total_topics
    from public.topics t
    where t.user_id = v_user_id
  ),
  plan_data as (
    select coalesce(s.plan, 'free') as user_plan
    from public.subscriptions s
    where s.user_id = v_user_id
    limit 1
  ),
  streak_data as (
    select public.get_user_streak_summary(v_user_id) as payload
  ),
  week_topics as (
    select
      s.topic_id,
      max(s.topic_name) filter (where s.topic_name is not null) as topic_name,
      sum(s.total_seconds)::bigint as total_seconds
    from session_data s
    where s.local_start >= ((now() at time zone tz) - interval '7 days')
    group by s.topic_id
  ),
  week_top as (
    select *
    from week_topics
    order by total_seconds desc nulls last
    limit 1
  ),
  last_session as (
    select
      s.topic_id,
      s.topic_name,
      coalesce(s.total_seconds, 0)::bigint as total_seconds,
      s.start_time
    from public.study_sessions s
    where s.user_id = v_user_id
      and s.deleted_at is null
    order by s.start_time desc nulls last
    limit 1
  ),
  quick_seed as (
    select jsonb_build_object(
      'top_topic_id', week_top.topic_id,
      'top_topic_name', week_top.topic_name,
      'top_topic_seconds', coalesce(week_top.total_seconds, 0),
      'last_topic_id', last_session.topic_id,
      'last_topic_name', last_session.topic_name,
      'last_total_seconds', coalesce(last_session.total_seconds, 0),
      'last_started_at', last_session.start_time
    ) as payload
    from (select 1) seed
    left join week_top on true
    left join last_session on true
  )
  select
    totals.total_seconds,
    totals.total_sessions,
    topic_count.total_topics,
    today_key.today_seconds,
    study_days_json.payload,
    coalesce((select user_plan from plan_data), 'free'),
    streak_data.payload,
    coalesce((select payload from quick_seed), '{}'::jsonb) as quick_start_seed
  from totals, today_key, topic_count, study_days_json, streak_data, quick_seed;
end;
$$;

grant execute on function public.get_dashboard_metrics(text, uuid) to authenticated;

create or replace function public.get_quick_start_seed(
  p_timezone text default 'UTC',
  p_user_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := coalesce(p_user_id, auth.uid());
  tz text := coalesce(p_timezone, 'UTC');
  result jsonb := '{}'::jsonb;
begin
  if v_user_id is null then
    return result;
  end if;

  with session_data as (
    select
      s.start_time,
      s.start_time at time zone tz as local_start,
      coalesce(s.total_seconds, 0)::bigint as total_seconds,
      s.topic_id,
      s.topic_name
    from public.study_sessions s
    where s.user_id = v_user_id
      and s.deleted_at is null
      and s.start_time is not null
  ),
  week_topics as (
    select
      s.topic_id,
      max(s.topic_name) filter (where s.topic_name is not null) as topic_name,
      sum(s.total_seconds)::bigint as total_seconds
    from session_data s
    where s.local_start >= ((now() at time zone tz) - interval '7 days')
    group by s.topic_id
  ),
  week_top as (
    select *
    from week_topics
    order by total_seconds desc nulls last
    limit 1
  ),
  last_session as (
    select
      s.topic_id,
      s.topic_name,
      coalesce(s.total_seconds, 0)::bigint as total_seconds,
      s.start_time
    from public.study_sessions s
    where s.user_id = v_user_id
      and s.deleted_at is null
    order by s.start_time desc nulls last
    limit 1
  )
  select jsonb_build_object(
    'top_topic_id', week_top.topic_id,
    'top_topic_name', week_top.topic_name,
    'top_topic_seconds', coalesce(week_top.total_seconds, 0),
    'last_topic_id', last_session.topic_id,
    'last_topic_name', last_session.topic_name,
    'last_total_seconds', coalesce(last_session.total_seconds, 0),
    'last_started_at', last_session.start_time
  )
  into result
  from (select 1) seed
  left join week_top on true
  left join last_session on true;

  return coalesce(result, '{}'::jsonb);
end;
$$;

grant execute on function public.get_quick_start_seed(text, uuid) to authenticated;
