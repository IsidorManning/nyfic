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
  if v_user_id is null then
    return;
  end if;

  return query
  with session_data as (
    select
      s.start_time at time zone tz as local_start,
      coalesce(s.total_seconds, 0)::bigint as total_seconds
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
  )
  select
    totals.total_seconds,
    totals.total_sessions,
    topic_count.total_topics,
    today_key.today_seconds,
    study_days_json.payload,
    coalesce((select user_plan from plan_data), 'free'),
    streak_data.payload
  from totals, today_key, topic_count, study_days_json, streak_data;
end;
$$;

grant execute on function public.get_dashboard_metrics(text, uuid) to authenticated;

create or replace function public.get_ai_metrics(p_user_id uuid default null)
returns table (
  message_count integer,
  conversation_count integer,
  flashcard_count integer,
  insight_count integer,
  last_insight_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := coalesce(p_user_id, auth.uid());
begin
  if v_user_id is null then
    return;
  end if;

  return query
  select
    coalesce(a.message_count, 0),
    coalesce(a.conversation_count, 0),
    coalesce(a.flashcard_count, 0),
    coalesce(a.insight_count, 0),
    a.last_insight_at
  from public.ai_usage a
  where a.user_id = v_user_id
  union all
  select 0, 0, 0, 0, null
  where not exists (
    select 1 from public.ai_usage u where u.user_id = v_user_id
  )
  limit 1;
end;
$$;

grant execute on function public.get_ai_metrics(uuid) to authenticated;

create or replace function public.get_dashboard_insights(
  p_reference timestamptz default now(),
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
  reference_ts timestamptz := coalesce(p_reference, now());
  reference_local timestamp without time zone := (reference_ts at time zone tz);
  result jsonb := '{}'::jsonb;
begin
  if v_user_id is null then
    return null;
  end if;

  with session_rows as (
    select
      s.start_time,
      s.start_time at time zone tz as local_start,
      coalesce(s.total_seconds, 0)::bigint as total_seconds,
      coalesce(s.break_time, 0)::bigint as break_seconds,
      coalesce(s.paused_seconds, 0)::bigint as paused_seconds,
      coalesce(s.added_time, 0)::bigint as added_seconds,
      coalesce(s.pause_count, 0)::int as pause_count,
      coalesce(s.topic_name, 'Uncategorized') as topic_name,
      coalesce(s.interrupted, false) as interrupted
    from public.study_sessions s
    where s.user_id = v_user_id
      and s.deleted_at is null
      and s.start_time is not null
  ),
  bounds as (
    select
      date_trunc('month', reference_local)::date as month_start,
      (date_trunc('month', reference_local) + interval '1 month')::date as month_end,
      date_trunc('week', reference_local)::date as week_start
  ),
  month_series as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'date', to_char(day, 'YYYY-MM-DD'),
      'total_seconds', total_seconds
    ) order by day), '[]'::jsonb) as payload
    from (
      select date(local_start) as day, sum(total_seconds)::bigint as total_seconds
      from session_rows, bounds
      where date(local_start) >= bounds.month_start
        and date(local_start) < bounds.month_end
      group by date(local_start)
    ) t
  ),
  weekly_distribution as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'index', idx,
      'total_seconds', coalesce(w.total_seconds, 0)
    ) order by idx), '[]'::jsonb) as payload
    from (
      select generate_series(0, 6) as idx
    ) series
    left join (
      select ((extract(dow from local_start)::int + 6) % 7) as idx,
             sum(total_seconds)::bigint as total_seconds
      from session_rows
      group by 1
    ) w on w.idx = series.idx
  ),
  weekday_arrays as (
    select
      coalesce(jsonb_agg(coalesce(w.total_seconds, 0) order by idx), '[]'::jsonb) as totals,
      coalesce(jsonb_agg(coalesce(w.session_count, 0) order by idx), '[]'::jsonb) as counts
    from (
      select generate_series(0, 6) as idx
    ) series
    left join (
      select ((extract(dow from local_start)::int + 6) % 7) as idx,
             sum(total_seconds)::bigint as total_seconds,
             count(*)::bigint as session_count
      from session_rows
      group by 1
    ) w on w.idx = series.idx
  ),
  hourly_arrays as (
    select
      coalesce(jsonb_agg(coalesce(h.total_seconds, 0) order by idx), '[]'::jsonb) as totals,
      coalesce(jsonb_agg(coalesce(h.session_count, 0) order by idx), '[]'::jsonb) as counts
    from (
      select generate_series(0, 23) as idx
    ) series
    left join (
      select extract(hour from local_start)::int as idx,
             sum(total_seconds)::bigint as total_seconds,
             count(*)::bigint as session_count
      from session_rows
      group by 1
    ) h on h.idx = series.idx
  ),
  hourly_productivity as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'hour', idx,
      'studyHours', coalesce(p.study_hours, 0),
      'effectiveHours', coalesce(p.effective_hours, 0)
    ) order by idx), '[]'::jsonb) as payload
    from (
      select generate_series(0, 23) as idx
    ) series
    left join (
      select
        extract(hour from local_start)::int as idx,
        avg(total_seconds / 3600.0) as study_hours,
        avg(greatest(total_seconds - break_seconds - paused_seconds, 0) / 3600.0) as effective_hours
      from session_rows
      group by 1
    ) p on p.idx = series.idx
  ),
  hourly_focus as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'hour', idx,
      'avgFocusRatio', coalesce(f.avg_ratio, 0),
      'avgFocusHours', coalesce(f.avg_focus_hours, 0)
    ) order by idx), '[]'::jsonb) as payload
    from (
      select generate_series(0, 23) as idx
    ) series
    left join (
      select
        extract(hour from local_start)::int as idx,
        avg(
          case
            when total_seconds > 0 then greatest(total_seconds - break_seconds - paused_seconds, 0)::numeric / nullif(total_seconds, 0)
            else null
          end
        ) as avg_ratio,
        avg(greatest(total_seconds - break_seconds - paused_seconds, 0) / 3600.0) as avg_focus_hours
      from session_rows
      group by 1
    ) f on f.idx = series.idx
  ),
  efficiency_metrics as (
    select jsonb_build_object(
      'avgPausedMinutes',
      case when count(*) > 0 then sum(paused_seconds) / 60.0 / count(*) else 0 end,
      'avgPauseCount',
      case when count(*) > 0 then sum(pause_count)::numeric / count(*) else 0 end,
      'totalPausedMinutes', sum(paused_seconds) / 60.0,
      'avgBreakMinutes',
      case when count(*) > 0 then sum(break_seconds) / 60.0 / count(*) else 0 end,
      'interruptedCount', sum(case when interrupted then 1 else 0 end),
      'completedCount', sum(case when interrupted then 0 else 1 end)
    ) as payload
    from session_rows
  ),
  added_histogram as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'day', idx,
      'minutes', coalesce(a.minutes, 0)
    ) order by idx), '[]'::jsonb) as payload
    from (
      select generate_series(0, 6) as idx
    ) series
    left join (
      select ((extract(dow from local_start)::int + 6) % 7) as idx,
             sum(added_seconds) / 60.0 as minutes
      from session_rows
      where added_seconds > 0
      group by 1
    ) a on a.idx = series.idx
  ),
  added_time_metrics as (
    select jsonb_build_object(
      'pie', jsonb_build_array(
        jsonb_build_object('name', 'Added Time', 'value', added_sessions),
        jsonb_build_object('name', 'No Added Time', 'value', total_sessions - added_sessions)
      ),
      'histogram', added_histogram.payload,
      'avgAddedMinutes',
      case when total_sessions > 0 then total_added / 60.0 / total_sessions else 0 end,
      'avgAddedMinutesWhenAdded',
      case when added_sessions > 0 then total_added / 60.0 / added_sessions else 0 end
    ) as payload
    from (
      select
        (select count(*) from session_rows) as total_sessions,
        (select count(*) from session_rows where added_seconds > 0) as added_sessions,
        (select coalesce(sum(added_seconds), 0)::bigint from session_rows) as total_added
    ) totals, added_histogram
  ),
  topic_distribution as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'name', topic_name,
      'studyTime', total_seconds,
      'sessions', session_count
    ) order by total_seconds desc), '[]'::jsonb) as payload
    from (
      select topic_name,
             sum(total_seconds)::bigint as total_seconds,
             count(*)::bigint as session_count
      from session_rows
      where topic_name is not null and length(trim(topic_name)) > 0
      group by topic_name
    ) t
  ),
  goals_summary as (
    select jsonb_build_object(
      'total', count(*),
      'active', sum(case when goal_status = 'active' then 1 else 0 end),
      'completed', sum(case when goal_status = 'completed' then 1 else 0 end),
      'archived', sum(case when goal_status = 'archived' then 1 else 0 end)
    ) as payload
    from public.study_goals
    where user_id = v_user_id
  ),
  week_bounds as (
    select week_start, week_start + interval '7 days' as week_end
    from bounds
  ),
  week_sessions as (
    select *
    from session_rows, week_bounds
    where local_start >= week_bounds.week_start
      and local_start < week_bounds.week_end
  ),
  week_focus as (
    select
      coalesce(sum(total_seconds), 0)::bigint as week_seconds,
      coalesce(avg(
        case
          when total_seconds > 0 then greatest(total_seconds - break_seconds - paused_seconds, 0)::numeric / nullif(total_seconds, 0)
          else null
        end
      ), 0) as week_focus_avg
    from week_sessions
  ),
  week_topic as (
    select topic_name as top_topic_week
    from (
      select topic_name,
             sum(total_seconds)::bigint as total_seconds,
             row_number() over (order by sum(total_seconds) desc nulls last) as rn
      from week_sessions
      where topic_name is not null and length(trim(topic_name)) > 0
      group by topic_name
    ) ranked
    where rn = 1
  ),
  all_topic as (
    select topic_name as top_topic_all
    from (
      select topic_name,
             sum(total_seconds)::bigint as total_seconds,
             row_number() over (order by sum(total_seconds) desc nulls last) as rn
      from session_rows
      where topic_name is not null and length(trim(topic_name)) > 0
      group by topic_name
    ) ranked
    where rn = 1
  ),
  total_stats as (
    select
      coalesce(sum(total_seconds), 0)::bigint as total_seconds,
      count(*)::bigint as session_count,
      count(distinct date(local_start))::bigint as active_days
    from session_rows
  ),
  daily_all as (
    select date(local_start) as day, sum(total_seconds)::bigint as total_seconds
    from session_rows
    group by date(local_start)
  ),
  month_daily as (
    select day, total_seconds
    from daily_all, bounds
    where day >= bounds.month_start
      and day < bounds.month_end
  ),
  week_totals as (
    select date_trunc('week', local_start)::date as week, sum(total_seconds)::bigint as total_seconds
    from session_rows
    group by 1
  ),
  best_day as (
    select jsonb_build_object('date', to_char(day, 'YYYY-MM-DD'), 'seconds', total_seconds) as payload
    from daily_all
    order by total_seconds desc, day desc
    limit 1
  ),
  best_week as (
    select jsonb_build_object('week', to_char(week, 'YYYY-MM-DD'), 'seconds', total_seconds) as payload
    from week_totals
    order by total_seconds desc, week desc
    limit 1
  ),
  streak_lengths as (
    select coalesce(max(length), 0) as best_streak
    from (
      select count(*) as length
      from (
        select
          day,
          (day - ((row_number() over (order by day))::int) * interval '1 day') as grp
        from daily_all
      ) ordered
      group by grp
    ) s
  ),
  study_stats as (
    select jsonb_build_object(
      'daysFocused', coalesce((select count(*) from month_daily where total_seconds > 0), 0),
      'daysInMonth', coalesce((select (month_end - month_start) from bounds), 0),
      'avgHours',
        case
          when (select count(*) from month_daily where total_seconds > 0) > 0
          then (select sum(total_seconds) / 3600.0 from month_daily) /
               (select count(*) from month_daily where total_seconds > 0)
          else 0
        end,
      'totalHours', coalesce((select sum(total_seconds) / 3600.0 from month_daily), 0),
      'bestDay', coalesce((select payload from best_day), null),
      'bestWeek', coalesce((select payload from best_week), jsonb_build_object('week', null, 'seconds', 0)),
      'bestStreak', coalesce((select best_streak from streak_lengths), 0),
      'weekSeconds', coalesce((select week_seconds from week_focus), 0),
      'weekFocusAvg', coalesce((select week_focus_avg from week_focus), 0),
      'topTopicWeek', (select top_topic_week from week_topic),
      'topTopicAllTime', (select top_topic_all from all_topic),
      'weekdayTotals', weekday_arrays.totals,
      'weekdayCounts', weekday_arrays.counts,
      'hourlyTotals', hourly_arrays.totals,
      'hourlyCounts', hourly_arrays.counts,
      'avgDailyHours',
        case
          when (select active_days from total_stats) > 0
          then (select total_seconds from total_stats)::numeric /
               (select active_days from total_stats) / 3600.0
          else 0
        end,
      'avgSessionHours',
        case
          when (select session_count from total_stats) > 0
          then (select total_seconds from total_stats)::numeric /
               (select session_count from total_stats) / 3600.0
          else 0
        end
    ) as payload
    from weekday_arrays, hourly_arrays
  ),
  ai_usage as (
    select to_jsonb(t) as payload
    from public.get_ai_metrics(v_user_id) t
  )
  select jsonb_build_object(
    'studyStats', coalesce(study_stats.payload, '{}'::jsonb),
    'monthlySeries', coalesce(month_series.payload, '[]'::jsonb),
    'weeklyDistribution', coalesce(weekly_distribution.payload, '[]'::jsonb),
    'hourlyProductivity', coalesce(hourly_productivity.payload, '[]'::jsonb),
    'hourlyFocus', coalesce(hourly_focus.payload, '[]'::jsonb),
    'efficiencyMetrics', coalesce(efficiency_metrics.payload, '{}'::jsonb),
    'addedTime', coalesce(added_time_metrics.payload, '{}'::jsonb),
    'topicDistribution', coalesce(topic_distribution.payload, '[]'::jsonb),
    'goalsSummary', coalesce(goals_summary.payload, '{}'::jsonb),
    'aiUsage', (select payload from ai_usage limit 1)
  )
  into result
  from month_series,
       weekly_distribution,
       hourly_productivity,
       hourly_focus,
       efficiency_metrics,
       added_time_metrics,
       topic_distribution,
       goals_summary,
       study_stats;

  return result;
end;
$$;

grant execute on function public.get_dashboard_insights(timestamptz, text, uuid) to authenticated;
