alter table if exists public.user_settings
  add column if not exists sessions_sidebar_pinned boolean not null default false;

comment on column public.user_settings.sessions_sidebar_pinned is
  'Stores whether the Sessions sidebar should stay pinned open for the current user.';
