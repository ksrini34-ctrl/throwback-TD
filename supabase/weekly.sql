-- Weekly challenge: one row per player and week. Runs after schema.sql and friends.sql, and can be run again at any time.
-- It only adds: one table and two functions. Nobody touches the table directly. You see your own scores and those of accepted friends.
create table if not exists public.weekly_scores (
  week integer not null check (week > 0),
  user_id uuid not null references auth.users (id) on delete cascade,
  tries smallint not null default 0 check (tries between 0 and 3),
  score integer check (score between 0 and 9999),
  stars smallint not null default 0 check (stars between 0 and 7),
  us smallint, them smallint,
  at timestamptz not null default now(),
  primary key (week, user_id)
);
alter table public.weekly_scores enable row level security;
revoke all on public.weekly_scores from anon, authenticated;

-- Week 1 began on Monday, December 28, 2026 at midnight US Central. js/weekly.js counts the same way.
create or replace function public.wk_now() returns integer language sql stable set search_path = '' as $$
  select floor(extract(epoch from now() - timestamptz '2026-12-28 06:00:00+00') / 604800)::integer + 1 $$;

create or replace function public.wk_rows(p_week integer) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'me', w.id = auth.uid(), 'name', p.name, 'tries', coalesce(s.tries, 0), 'score', s.score, 'stars', coalesce(s.stars, 0), 'us', s.us, 'them', s.them)
    order by s.score desc nulls last, s.tries, p.name), '[]'::jsonb)
  from (select auth.uid() as id union select case when f.a = auth.uid() then f.b else f.a end from public.friends f where auth.uid() in (f.a, f.b) and f.status = 'yes') w
  left join public.players p on p.user_id = w.id
  left join public.weekly_scores s on s.user_id = w.id and s.week = p_week $$;

-- This week and last week, for you and your friends. 'now' lets a device with a wrong clock find the right week.
create or replace function public.weekly_board() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  return jsonb_build_object('now', floor(extract(epoch from now()) * 1000), 'week', public.wk_now(), 'rows', public.wk_rows(public.wk_now()), 'last', public.wk_rows(public.wk_now() - 1));
end $$;

-- Sent at kickoff (a try is used, no score yet) and again at the end. The best score and the most tries stay, so sending twice changes nothing.
-- A game begun before the week turned over still counts for three hours.
create or replace function public.weekly_put(p_week integer, p_tries integer, p_score integer, p_stars integer, p_us integer, p_them integer) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if p_week is distinct from public.wk_now() and p_week is distinct from (floor(extract(epoch from now() - interval '3 hours' - timestamptz '2026-12-28 06:00:00+00') / 604800)::integer + 1) then return public.weekly_board() || '{"closed":true}'::jsonb; end if;
  insert into public.weekly_scores as s (week, user_id, tries, score, stars, us, them)
    values (p_week, auth.uid(), least(greatest(coalesce(p_tries, 1), 1), 3), p_score, coalesce(p_stars, 0), p_us, p_them)
  on conflict (week, user_id) do update set tries = greatest(s.tries, excluded.tries),
    stars = case when excluded.score > coalesce(s.score, -1) then excluded.stars else s.stars end,
    us = case when excluded.score > coalesce(s.score, -1) then excluded.us else s.us end,
    them = case when excluded.score > coalesce(s.score, -1) then excluded.them else s.them end,
    at = case when excluded.score > coalesce(s.score, -1) then now() else s.at end,
    score = greatest(s.score, excluded.score);
  return public.weekly_board();
end $$;

revoke all on function public.wk_now(), public.wk_rows(integer), public.weekly_board(), public.weekly_put(integer, integer, integer, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.weekly_board(), public.weekly_put(integer, integer, integer, integer, integer, integer) to authenticated;
notify pgrst, 'reload schema';
