create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.user_onboarding (
  user_id uuid primary key references auth.users (id) on delete cascade,
  feedback_answer_option text,
  feedback_other_text text,
  feedback_remind_count integer not null default 0,
  feedback_answered_at timestamptz,
  feedback_last_prompted_at timestamptz,
  first_topic_at timestamptz,
  first_session_at timestamptz,
  first_stats_view_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_user_onboarding_updated_at
before update on public.user_onboarding
for each row
execute function public.set_updated_at();

alter table public.user_onboarding enable row level security;

create policy "Users can view their onboarding progress"
on public.user_onboarding
for select
using (auth.uid() = user_id);

create policy "Users can insert their onboarding progress"
on public.user_onboarding
for insert
with check (auth.uid() = user_id);

create policy "Users can update their onboarding progress"
on public.user_onboarding
for update
using (auth.uid() = user_id);

insert into public.user_onboarding (
  user_id,
  feedback_answer_option,
  feedback_other_text,
  feedback_remind_count,
  feedback_answered_at,
  feedback_last_prompted_at,
  created_at,
  updated_at
)
select
  uf.user_id,
  uf.answer_option,
  uf.other_text,
  coalesce(uf.remind_me_later_count, 0),
  case when uf.is_answered then coalesce(uf.updated_at, uf.created_at, now()) end,
  coalesce(uf.updated_at, uf.created_at, now()),
  coalesce(uf.created_at, now()),
  coalesce(uf.updated_at, uf.created_at, now())
from public.user_feedback as uf
on conflict (user_id) do nothing;
