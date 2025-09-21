# Session Lifecycle & Abandoned‑Session Handling

**High‑level:**  
A running timer lives in `public.active_sessions`. While it runs, the client sends a lightweight heartbeat via the RPC `public.heartbeat_active_session(id)` to stamp `last_ping_at` using the **server clock**. A cron job calls `public.sweep_active_sessions(max_hours := 12, idle_minutes := 10)` every 10 minutes. The sweeper finalizes any session that is **idle** or **over the hard cap** by inserting a row into `public.study_sessions` and deleting the active row.

---

## 1) Data model (minimal)

- **active_sessions** — the in‑progress timer.
  - Key fields: `id`, `user_id`, `start_time`, `is_running`, `last_ping_at`, `last_updated`, `paused_seconds`, `pause_count`, `break_time`, `added_time`, `topic_id`, `topic_name`, `notes`.
- **study_sessions** — the finalized (historical) timer.
  - Mirrors core metadata + `start_time`, `end_time`, `total_seconds`, `interrupted`.

> **Type alignment note:** Use `INTEGER` for `study_sessions.pause_count` and `study_sessions.added_time` (not `SMALLINT`) to avoid overflow.

---

## 2) Client heartbeat (RPC)

The client stamps activity while a session runs:

```sql
create or replace function public.heartbeat_active_session(p_id bigint)
returns void
language sql
security definer
set search_path = public, extensions
as $$
  update public.active_sessions
  set last_ping_at = now()
  where id = p_id;
$$;

grant execute on function public.heartbeat_active_session(bigint) to authenticated;
```

**Client behavior:** call `rpc('heartbeat_active_session', { p_id: <active_session_id> })`
- Immediately after start/resume/break changes,
- Every ~75–120 seconds while running,
- On tab visibility changes and when the browser regains network connectivity.

Server trigger (optional but recommended):

```sql
create or replace function public.stamp_active_sessions_last_updated()
returns trigger
language plpgsql as $$
begin
  new.last_updated := now();  -- server clock
  return new;
end;
$$;

drop trigger if exists trg_active_sessions_last_updated on public.active_sessions;
create trigger trg_active_sessions_last_updated
before update on public.active_sessions
for each row
execute function public.stamp_active_sessions_last_updated();
```

---

## 3) Sweeper (cron) schedule

```sql
-- Requires pg_cron installed in schema extensions
select cron.schedule(
  'sweep_active_sessions_every_10m',
  '*/10 * * * *',
  $$ select public.sweep_active_sessions(12, 10); $$  -- cap=12h, idle=10m
);
```

The sweeper runs as a privileged role and evaluates each row in `active_sessions` where `coalesce(is_running, true) = true`.

---

## 4) Decision logic (exact “if → then” rules)

Define:
```sql
last_seen := greatest(
  coalesce(last_ping_at, start_time),
  coalesce(last_updated, start_time),
  start_time
);
```

### A) **Idle cut‑off (user went away)**
**IF**  
`last_seen < now() - make_interval(mins => p_idle_minutes)`  
**THEN**  
- `stop_at := last_seen` (do **not** overcount beyond last activity),  
- Call: `finish_active_session_internal(id, 'idle', stop_at)`  
  - Insert into `study_sessions` with:
    - `start_time = active.start_time`
    - `end_time = stop_at`
    - `total_seconds = greatest(0, extract(epoch from (end_time - start_time))::int
                               - coalesce(paused_seconds, 0)
                               - coalesce(break_time, 0))`
    - Copy: `pause_count`, `paused_seconds`, `added_time`, `break_time`, `topic_id`, `topic_name`, `pomodoro`, `notes`
    - `interrupted = true`
  - Delete the row from `active_sessions`.

### B) **Hard cap cut‑off (zombie session)**
**IF**  
`start_time < now() - make_interval(hours => p_max_hours)`  
**THEN**  
- `stop_at := greatest(
    coalesce(last_ping_at, last_updated, start_time, now()),
    start_time,
    now() - make_interval(hours => p_max_hours)
  )`  
- Call: `finish_active_session_internal(id, 'cap', stop_at)`  
  - Insert into `study_sessions` as above (with `end_time = stop_at`, `interrupted = true`)  
  - Delete from `active_sessions`.

### C) **Manual end (user clicks stop)**
**IF** the user ends the timer in the UI,  
**THEN** the client computes `total_seconds` the same way, inserts a finalized row into `study_sessions`, and deletes its `active_sessions` row immediately.

---

## 5) Guarantees

- **No overcount on idle** — we finish at `last_seen`, not at the cron run time.  
- **Cap safety** — even without heartbeats, cap guarantees clean‑up.  
- **Server‑time authority** — `last_ping_at` and `last_updated` use `now()` on the server (no client clock drift).  
- **RLS & security** — finishing functions are `SECURITY DEFINER`; heartbeat is allowed for `authenticated` users via RPC; cron runs as a privileged role.

---

## 6) Configuration knobs

- `p_idle_minutes`: when a session is considered abandoned due to inactivity (e.g., 10).  
- `p_max_hours`: maximum allowed wall time for any session (e.g., 8–12).  
- **Heartbeat interval**: ~75–120s recommended; fewer writes, accurate “last seen”.  
- **Cron cadence**: every 5–10 minutes is typical.

---

## 7) Quick test checklist

1. Start a session → wait ~2 min → verify `last_ping_at` advances:
   ```sql
   select id, last_ping_at from public.active_sessions where id = <id>;
   ```
2. Hide the tab for `> p_idle_minutes` → next cron run should move it to `study_sessions` with `end_time = last_seen`.  
3. Let a session exceed `p_max_hours` → verify cap logic uses `end_time = cap` (not “now”).  
4. Confirm `study_sessions.pause_count` and `added_time` are `INTEGER` to avoid overflow.
