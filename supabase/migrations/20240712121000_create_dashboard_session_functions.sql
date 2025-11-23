create or replace function public.get_user_streak_summary(p_user_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := coalesce(p_user_id, auth.uid());
  v_plan text := 'free';
  v_is_pro boolean := false;
  allowance_weekend int := 1;
  allowance_weekday int := 0;
  session_dates date[];
  first_session date;
  today date := current_date;
  earliest date;
  day record;
  studied boolean;
  is_weekend boolean;
  week_key text;
  offset_to_monday int;
  week_start date;
  week_usage jsonb := '{}'::jsonb;
  week_data jsonb;
  weekend_used int;
  weekday_used int;
  frozen boolean;
  freeze_type text;
  current_streak int := 0;
  longest_streak int := 0;
  total_streak_days int := 0;
  streak_count int := 0;
  average_streak numeric := 0;
  streak_history jsonb := '[]'::jsonb;
  total_usage_weekend int := 0;
  total_usage_weekday int := 0;
  current_week_key text;
  usage_this_week jsonb;
  remaining_this_week jsonb;
  freeze_summary jsonb;
  result jsonb;
begin
  if v_user_id is null then
    return jsonb_build_object(
      'currentStreak', 0,
      'longestStreak', 0,
      'totalStreakDays', 0,
      'averageStreakLength', 0,
      'streakHistory', '[]'::jsonb,
      'freezeSummary', jsonb_build_object(
        'plan', v_plan,
        'allowances', jsonb_build_object('weekend', allowance_weekend, 'weekday', allowance_weekday),
        'usageThisWeek', jsonb_build_object('weekend', 0, 'weekday', 0, 'total', 0),
        'remainingThisWeek', jsonb_build_object('weekend', allowance_weekend, 'weekday', allowance_weekday, 'total', allowance_weekend + allowance_weekday),
        'totalUsage', jsonb_build_object('weekend', 0, 'weekday', 0, 'total', 0),
        'lastEvaluatedWeek', to_char(date_trunc('week', today)::date, 'YYYY-MM-DD')
      )
    );
  end if;

  select coalesce(plan, 'free')
  into v_plan
  from public.subscriptions
  where user_id = v_user_id
  limit 1;

  v_is_pro := v_plan = 'pro';
  allowance_weekend := case when v_is_pro then 2 else 1 end;
  allowance_weekday := case when v_is_pro then 1 else 0 end;

  select coalesce(array_agg(distinct s.start_time::date order by s.start_time::date), array[]::date[])
  into session_dates
  from public.study_sessions s
  where s.user_id = v_user_id
    and s.deleted_at is null
    and s.start_time is not null;

  select min(s.start_time::date)
  into first_session
  from public.study_sessions s
  where s.user_id = v_user_id
    and s.deleted_at is null
    and s.start_time is not null;

  if first_session is null then
    earliest := (date_trunc('month', today) - interval '1 month')::date;
  else
    earliest := first_session;
  end if;

  for day in
    select d::date as day_value
    from generate_series(earliest, today, interval '1 day') as g(d)
  loop
    studied := array_length(session_dates, 1) is not null and day.day_value = any(session_dates);
    offset_to_monday := ((extract(dow from day.day_value)::int + 6) % 7);
    week_start := day.day_value - offset_to_monday;
    week_key := to_char(week_start, 'YYYY-MM-DD');
    current_week_key := to_char(date_trunc('week', today), 'YYYY-MM-DD');

    week_data := coalesce(week_usage -> week_key, jsonb_build_object('weekend', 0, 'weekday', 0));
    weekend_used := coalesce((week_data ->> 'weekend')::int, 0);
    weekday_used := coalesce((week_data ->> 'weekday')::int, 0);

    frozen := false;
    freeze_type := null;
    is_weekend := extract(dow from day.day_value) in (0, 6);

    if studied then
      current_streak := current_streak + 1;
      total_streak_days := total_streak_days + 1;
    else
      if day.day_value <> today then
        if is_weekend then
          if weekend_used < allowance_weekend then
            weekend_used := weekend_used + 1;
            frozen := true;
            freeze_type := 'weekend';
          end if;
        else
          if weekday_used < allowance_weekday then
            weekday_used := weekday_used + 1;
            frozen := true;
            freeze_type := 'weekday';
          end if;
        end if;

        if not frozen then
          if current_streak > 0 then
            longest_streak := greatest(longest_streak, current_streak);
            streak_count := streak_count + 1;
          end if;
          current_streak := 0;
        end if;
      end if;
    end if;

    longest_streak := greatest(longest_streak, current_streak);

    week_usage := week_usage || jsonb_build_object(
      week_key,
      jsonb_build_object('weekend', weekend_used, 'weekday', weekday_used)
    );

    streak_history := streak_history || jsonb_build_array(
      jsonb_build_object(
        'date', to_char(day.day_value, 'YYYY-MM-DD'),
        'currentStreak', current_streak,
        'longestStreak', longest_streak,
        'totalStreakDays', total_streak_days,
        'studied', studied,
        'frozen', frozen,
        'freezeType', freeze_type,
        'weekUsage', jsonb_build_object('weekend', weekend_used, 'weekday', weekday_used),
        'allowances', jsonb_build_object('weekend', allowance_weekend, 'weekday', allowance_weekday),
        'plan', v_plan
      )
    );
  end loop;

  if current_streak > 0 then
    streak_count := streak_count + 1;
  end if;

  if streak_count > 0 then
    average_streak := total_streak_days::numeric / streak_count;
  end if;

  for day in
    select key::text, value
    from jsonb_each(week_usage)
  loop
    weekend_used := coalesce((day.value ->> 'weekend')::int, 0);
    weekday_used := coalesce((day.value ->> 'weekday')::int, 0);
    total_usage_weekend := total_usage_weekend + weekend_used;
    total_usage_weekday := total_usage_weekday + weekday_used;
  end loop;

  current_week_key := to_char(date_trunc('week', today), 'YYYY-MM-DD');
  week_data := coalesce(week_usage -> current_week_key, jsonb_build_object('weekend', 0, 'weekday', 0));
  usage_this_week := jsonb_build_object(
    'weekend', coalesce((week_data ->> 'weekend')::int, 0),
    'weekday', coalesce((week_data ->> 'weekday')::int, 0),
    'total', coalesce((week_data ->> 'weekend')::int, 0) + coalesce((week_data ->> 'weekday')::int, 0)
  );

  remaining_this_week := jsonb_build_object(
    'weekend', greatest(allowance_weekend - (usage_this_week ->> 'weekend')::int, 0),
    'weekday', greatest(allowance_weekday - (usage_this_week ->> 'weekday')::int, 0),
    'total', greatest(allowance_weekend + allowance_weekday - (usage_this_week ->> 'total')::int, 0)
  );

  freeze_summary := jsonb_build_object(
    'plan', v_plan,
    'allowances', jsonb_build_object('weekend', allowance_weekend, 'weekday', allowance_weekday),
    'usageThisWeek', usage_this_week,
    'remainingThisWeek', remaining_this_week,
    'totalUsage', jsonb_build_object(
      'weekend', total_usage_weekend,
      'weekday', total_usage_weekday,
      'total', total_usage_weekend + total_usage_weekday
    ),
    'lastEvaluatedWeek', current_week_key
  );

  result := jsonb_build_object(
    'currentStreak', current_streak,
    'longestStreak', longest_streak,
    'totalStreakDays', total_streak_days,
    'averageStreakLength', average_streak,
    'streakHistory', streak_history,
    'freezeSummary', freeze_summary
  );

  return result;
end;
$$;

grant execute on function public.get_user_streak_summary(uuid) to authenticated;

create or replace function public.get_dashboard_metrics(p_timezone text default 'UTC', p_user_id uuid default null)
returns table (
  total_study_seconds bigint,
  total_sessions bigint,
  total_topics bigint,
  today_seconds bigint,
  study_days jsonb,
  plan text,
  streak jsonb
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := coalesce(p_user_id, auth.uid());
  tz text := coalesce(p_timezone, 'UTC');
begin
  return query
  with session_data as (
    select
      s.start_time at time zone tz as local_start,
      s.total_seconds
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
    select coalesce(plan, 'free') as plan
    from public.subscriptions
    where user_id = v_user_id
    limit 1
  ),
  streak_data as (
    select public.get_user_streak_summary(v_user_id) as payload
  )
  select
    totals.total_seconds,
    totals.total_sessions,
    topic_count.total_topics,
    today_key.today_seconds,
    study_days_json.payload,
    (select plan from plan_data),
    streak_data.payload
  from totals, today_key, topic_count, study_days_json, streak_data;
end;
$$;

grant execute on function public.get_dashboard_metrics(text, uuid) to authenticated;

create or replace function public.get_session_metrics(p_session_id uuid, p_timezone text default 'UTC', p_user_id uuid default null)
returns table (
  focus_seconds bigint,
  break_seconds bigint,
  paused_seconds bigint,
  pause_count integer,
  added_seconds bigint,
  start_time timestamptz,
  end_time timestamptz,
  is_pomodoro boolean,
  progress_snapshot jsonb,
  streak jsonb
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := coalesce(p_user_id, auth.uid());
  tz text := coalesce(p_timezone, 'UTC');
  session_row record;
  same_day_count int := 0;
  total_sessions bigint := 0;
  total_seconds bigint := 0;
  streak jsonb;
begin
  if v_user_id is null then
    return;
  end if;

  select
    s.total_seconds,
    s.break_time,
    s.paused_seconds,
    s.pause_count,
    s.added_time,
    s.start_time,
    s.end_time,
    s.pomodoro
  into session_row
  from public.study_sessions s
  where s.id = p_session_id
    and s.user_id = v_user_id
    and s.deleted_at is null;

  if not found then
    return;
  end if;

  select count(*)::bigint, coalesce(sum(total_seconds), 0)::bigint
  into total_sessions, total_seconds
  from public.study_sessions
  where user_id = v_user_id
    and deleted_at is null;

  if session_row.start_time is not null then
    select count(*)::int
    into same_day_count
    from public.study_sessions
    where user_id = v_user_id
      and deleted_at is null
      and start_time::date = session_row.start_time::date;
  end if;

  streak := public.get_user_streak_summary(v_user_id);

  return query
  select
    coalesce(session_row.total_seconds, 0)::bigint as focus_seconds,
    coalesce(session_row.break_time, 0)::bigint as break_seconds,
    coalesce(session_row.paused_seconds, 0)::bigint as paused_seconds,
    coalesce(session_row.pause_count, 0)::int as pause_count,
    coalesce(session_row.added_time, 0)::bigint as added_seconds,
    session_row.start_time,
    session_row.end_time,
    coalesce(session_row.pomodoro, false) as is_pomodoro,
    jsonb_build_object(
      'totalSessions', total_sessions,
      'totalSeconds', total_seconds,
      'sameDayCount', same_day_count,
      'currentStreak', streak ->> 'currentStreak'
    ),
    streak;
end;
$$;

grant execute on function public.get_session_metrics(uuid, text, uuid) to authenticated;
