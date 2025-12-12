begin;

alter table public.session_settings
  add column if not exists timer_sound_volume double precision not null default 0.7,
  add column if not exists timer_sound_muted boolean not null default false,
  add column if not exists timer_sound_pack text not null default 'default',
  add column if not exists timer_sound_overrides jsonb not null default '{}'::jsonb;

comment on column public.session_settings.timer_sound_volume is 'Stores the normalized (0-1) volume preference for session sound effects.';
comment on column public.session_settings.timer_sound_muted is 'Indicates whether timer sound effects should be muted.';
comment on column public.session_settings.timer_sound_pack is 'Identifies which bundled sound pack the user selected.';
comment on column public.session_settings.timer_sound_overrides is 'JSON map of event keys to custom sound asset paths.';

commit;
