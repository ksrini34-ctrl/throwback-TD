-- Online leagues that move on by themselves. Runs after schema.sql, and can be run again at any time.
-- It only adds: one table, one trigger and a few functions. Leagues without a schedule are as before.
--  - The commissioner sets a schedule (league_auto_set). When a step is due, robot_tick hands out a one-time key for that league and sends it to
--    api/league.js on the site, which does exactly what the commissioner's device does: get the league, sim one step, save it.
--  - The key works for one league and a few minutes. With it the robot_ functions act as the commissioner, so league_save keeps its checks: it names
--    the version it simmed, and when anybody else got there first nothing is saved. The same week can never be simmed twice.
--  - What starts robot_tick every minute is in auto-clock.sql. Run that one when api/league.js is on the live site.
create table if not exists public.league_auto (
  league_id uuid primary key references public.leagues (id) on delete cascade,
  is_on boolean not null default false,
  hours integer not null check (hours between 1 and 720),
  start_at timestamptz not null,          -- the schedule: this moment and every so many hours after it
  next_at timestamptz not null,           -- the step everybody sees
  try_at timestamptz not null,            -- when to look at it (again)
  why text check (why in ('game', 'draft', 'deadline', 'sim', 'version')), -- why it is not done yet although it is due
  tries integer not null default 0,
  key text, key_until timestamptz,
  seen_at timestamptz not null default now() -- the last time anybody had the league open
);
alter table public.league_auto enable row level security;
revoke all on public.league_auto from anon, authenticated;

-- The first moment of the schedule that is at least half a step away, so a week simmed by hand never gets followed right away by the next one.
create or replace function public.robot_slot(p_start timestamptz, p_hours integer) returns timestamptz language sql stable set search_path = '' as $$
  select p_start + make_interval(hours => p_hours * greatest(0, ceil((extract(epoch from now() - p_start) / 3600 + p_hours / 2.0) / p_hours)::integer)) $$;
-- Longer than this without anybody opening the league and it waits: three days, or four steps if that is more.
create or replace function public.robot_awake(p_seen timestamptz, p_hours integer) returns boolean language sql stable set search_path = '' as $$
  select p_seen > now() - greatest(interval '3 days', make_interval(hours => p_hours * 4)) $$;
-- Whoever saved the league, by hand or by schedule: the countdown goes to the next step.
create or replace function public.robot_moved() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.league_auto set next_at = public.robot_slot(start_at, hours), try_at = public.robot_slot(start_at, hours), why = null, tries = 0, key = null, key_until = null where league_id = new.id;
  return null;
end $$;
drop trigger if exists robot_moved on public.leagues;
create trigger robot_moved after update of rev on public.leagues for each row when (new.rev is distinct from old.rev) execute function public.robot_moved();

-- ==== for the people in the league ====
create or replace function public.league_auto_get(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a public.league_auto;
begin
  perform public.lg_in(p_id); select * into a from public.league_auto where league_id = p_id;
  if a.is_on and not public.robot_awake(a.seen_at, a.hours) then -- somebody is back
    update public.league_auto set next_at = public.robot_slot(start_at, hours), try_at = public.robot_slot(start_at, hours), why = null, tries = 0, seen_at = now() where league_id = p_id returning * into a;
  elsif a.seen_at < now() - interval '10 minutes' then update public.league_auto set seen_at = now() where league_id = p_id; end if;
  return jsonb_build_object('on', coalesce(a.is_on, false), 'hours', a.hours, 'next', floor(extract(epoch from a.next_at) * 1000), 'why', a.why, 'now', floor(extract(epoch from now()) * 1000),
    'late', coalesce(a.is_on and a.try_at < now() - interval '2 minutes' and coalesce(a.key_until < now(), true), false));
end $$;
-- The commissioner's schedule. p_first: when the first step is; empty means one full step from now. Turning it off keeps the numbers.
create or replace function public.league_auto_set(p_id uuid, p_on boolean, p_hours integer, p_first timestamptz default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare f timestamptz := coalesce(p_first, now() + make_interval(hours => p_hours));
begin
  perform public.lg_boss(p_id);
  if p_on is null or p_hours is null or p_hours not between 1 and 720 or f > now() + interval '31 days' or p_on and f < now() - interval '1 minute' then raise exception 'bad_auto' using errcode = 'P0001'; end if;
  insert into public.league_auto (league_id, is_on, hours, start_at, next_at, try_at) values (p_id, p_on, p_hours, f, f, f)
    on conflict (league_id) do update set is_on = p_on, hours = p_hours, start_at = f, next_at = f, try_at = f, why = null, tries = 0, key = null, key_until = null, seen_at = now();
  return public.league_auto_get(p_id);
end $$;

-- ==== the robot ====
create or replace function public.robot_key(p_id uuid) returns text language plpgsql security definer set search_path = '' as $$
declare k text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin -- a try that is never heard of again is repeated later and later, up to six hours
  update public.league_auto set key = k, key_until = now() + interval '4 minutes', tries = tries + 1, try_at = now() + least(interval '6 hours', interval '5 minutes' * power(2, least(tries, 8))) where league_id = p_id;
  return k;
end $$;
-- A step is late and the commissioner has the league open: their page may ask the site itself.
create or replace function public.league_auto_late(p_id uuid) returns text language plpgsql security definer set search_path = '' as $$
begin
  perform public.lg_boss(p_id);
  if not (public.league_auto_get(p_id) ->> 'late')::boolean then return null; end if;
  return public.robot_key(p_id);
end $$;
create or replace function public.robot_tick() returns integer language plpgsql security definer set search_path = '' as $$
declare x uuid; n integer := 0;
begin
  for x in select league_id from public.league_auto where is_on and try_at <= now() and coalesce(key_until < now(), true) and public.robot_awake(seen_at, hours) order by try_at limit 5 for update skip locked loop
    perform net.http_post(url := 'https://throwback-td-five.vercel.app/api/league', body := jsonb_build_object('id', x, 'key', public.robot_key(x)), timeout_milliseconds := 60000); n := n + 1;
  end loop;
  return n;
end $$;
-- Checks the key and goes on as the commissioner of that one league, until the end of this call.
create or replace function public.robot_in(p_id uuid, p_key text) returns public.league_auto language plpgsql security definer set search_path = '' as $$
declare a public.league_auto; u uuid;
begin
  perform 1 from public.leagues where id = p_id for update; -- the league first, as everywhere else
  select * into a from public.league_auto where league_id = p_id and is_on and key = p_key and key_until > now() for update;
  if a.league_id is null then raise exception 'robot_key' using errcode = 'P0001'; end if;
  select commish into u from public.leagues where id = p_id;
  if u is null then select user_id into u from public.league_members where league_id = p_id order by joined_at, user_id limit 1; update public.leagues set commish = u where id = p_id; end if;
  perform set_config('request.jwt.claim.sub', u::text, true), set_config('request.jwt.claims', jsonb_build_object('sub', u, 'role', 'authenticated')::text, true);
  return a;
end $$;
create or replace function public.robot_get(p_id uuid, p_key text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a public.league_auto := public.robot_in(p_id, p_key);
begin
  return jsonb_build_object('late', floor(extract(epoch from now() - a.next_at)), 'league', public.league_get(p_id, null, 0), 'market', public.league_market(p_id), 'live', public.league_live(p_id));
end $$;
create or replace function public.robot_save(p_id uuid, p_key text, p_rev integer, p_move bigint, p_meta jsonb, p_data text, p_bids integer) returns jsonb language plpgsql security definer set search_path = '' as $$
begin perform public.robot_in(p_id, p_key); return public.league_save(p_id, p_rev, p_move, p_meta, p_data, p_bids); end $$;
-- Not now: look again in p_secs. Also gives the key back.
create or replace function public.robot_wait(p_id uuid, p_key text, p_secs integer, p_why text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.robot_in(p_id, p_key);
  update public.league_auto set try_at = now() + make_interval(secs => least(greatest(p_secs, 30), 86400)), why = p_why, tries = 0, key = null, key_until = null where league_id = p_id;
end $$;
-- The draft of people who pick for themselves is opened at its time and gets an hour.
create or replace function public.robot_draft(p_id uuid, p_key text, p_rev integer, p_move bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  perform public.robot_in(p_id, p_key); r := public.league_gm(p_id, '{"t": "start"}', p_rev, p_move);
  if (r ->> 'ok')::boolean then update public.league_auto set next_at = now() + interval '1 hour', try_at = now() + interval '1 hour', why = null, tries = 0, key = null, key_until = null where league_id = p_id; end if;
  return r;
end $$;

revoke all on function public.robot_slot(timestamptz, integer), public.robot_awake(timestamptz, integer), public.robot_moved(), public.robot_key(uuid), public.robot_tick(), public.robot_in(uuid, text), public.league_auto_get(uuid), public.league_auto_set(uuid, boolean, integer, timestamptz), public.league_auto_late(uuid),
  public.robot_get(uuid, text), public.robot_save(uuid, text, integer, bigint, jsonb, text, integer), public.robot_wait(uuid, text, integer, text), public.robot_draft(uuid, text, integer, bigint) from public, anon, authenticated;
grant execute on function public.league_auto_get(uuid), public.league_auto_set(uuid, boolean, integer, timestamptz), public.league_auto_late(uuid) to authenticated;
-- The site calls these without an account. Without a key that is good right now they do nothing.
grant execute on function public.robot_get(uuid, text), public.robot_save(uuid, text, integer, bigint, jsonb, text, integer), public.robot_wait(uuid, text, integer, text), public.robot_draft(uuid, text, integer, bigint) to anon;
notify pgrst, 'reload schema';
