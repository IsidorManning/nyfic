create table if not exists public.user_customizations (
  user_id uuid not null references auth.users (id) on delete cascade,
  surface_id text not null,
  widget_values jsonb not null default '{}'::jsonb,
  block_values jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, surface_id)
);

create trigger set_user_customizations_updated_at
before update on public.user_customizations
for each row
execute function public.set_updated_at();

alter table public.user_customizations enable row level security;

create policy "Users can select their customizations"
on public.user_customizations
for select
using (auth.uid() = user_id);

create policy "Users can upsert their customizations"
on public.user_customizations
for insert
with check (auth.uid() = user_id);

create policy "Users can update their customizations"
on public.user_customizations
for update
using (auth.uid() = user_id);
