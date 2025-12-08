begin;

alter table public.user_feedback
  add column if not exists customization_experience jsonb not null default '{}'::jsonb;

comment on column public.user_feedback.customization_experience is
  'Tracks whether a user has interacted with customization entry points per surface.';

alter table public.user_feedback enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'user_feedback'
      and policyname = 'Users select their feedback'
  ) then
    create policy "Users select their feedback"
      on public.user_feedback
      for select
      using (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'user_feedback'
      and policyname = 'Users upsert their feedback'
  ) then
    create policy "Users upsert their feedback"
      on public.user_feedback
      for insert
      with check (auth.uid() = user_id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'user_feedback'
      and policyname = 'Users update their feedback'
  ) then
    create policy "Users update their feedback"
      on public.user_feedback
      for update
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end $$;

commit;

