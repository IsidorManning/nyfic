begin;

create table if not exists public.spotify_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  spotify_user_id text not null,
  display_name text,
  email text,
  product text,
  avatar_url text,
  refresh_token text not null,
  scopes text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists spotify_connections_user_id_key on public.spotify_connections (user_id);
create index if not exists spotify_connections_spotify_user_id_idx on public.spotify_connections (spotify_user_id);

create or replace function public.touch_spotify_connections_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$ language plpgsql;

drop trigger if exists spotify_connections_set_updated_at on public.spotify_connections;
create trigger spotify_connections_set_updated_at
  before update on public.spotify_connections
  for each row
  execute procedure public.touch_spotify_connections_updated_at();

alter table public.spotify_connections enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'spotify_connections'
      and policyname = 'Users can manage their Spotify connection'
  ) then
    create policy "Users can manage their Spotify connection"
      on public.spotify_connections
      for all
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end;
$$;

comment on table public.spotify_connections is 'Stores per-user Spotify OAuth credentials and profile metadata.';
comment on column public.spotify_connections.scopes is 'Ordered list of Spotify scopes granted by the user.';

commit;
