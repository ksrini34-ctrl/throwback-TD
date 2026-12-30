-- Watching a league game you are not in. Runs after schema.sql, and can be run again at any time.
-- It only adds: one table, three functions and one rule on the live channel. The version before keeps working with it.
--  - live_watch only reads the game, and never waits for or holds up the two who play it.
--  - The channel rule is for listening. Sending stays with the two people in the game, so somebody who watches cannot change anything.
create table if not exists public.live_watchers (
  game_id uuid not null,                  -- no reference on purpose: that would lock the game's row
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default '',
  seen_at timestamptz not null default now(),
  primary key (game_id, user_id)
);
alter table public.live_watchers enable row level security;
revoke all on public.live_watchers from anon, authenticated;

-- How a game in your league stands. The setup comes along the first time (no p_seq), the game when it is newer.
create or replace function public.live_watch(p_id uuid, p_seq integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g public.live_games; n text;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into g from public.live_games where id = p_id;
  select name into n from public.league_members where league_id = g.league_id and user_id = me;
  if n is null then return jsonb_build_object('gone', true); end if; -- no such game, an exhibition, or not your league
  if me in (g.home, g.away) then return jsonb_build_object('mine', true); end if;
  delete from public.live_watchers where seen_at < now() - interval '1 day';
  insert into public.live_watchers (game_id, user_id, name) values (p_id, me, n) on conflict (game_id, user_id) do update set seen_at = now(), name = excluded.name;
  return jsonb_build_object('id', g.id, 'league', g.league_id, 'slot', g.slot, 'h', g.h, 'a', g.a, 'live', g.live, 'names', jsonb_build_array(g.home_name, g.away_name), 'men', jsonb_build_array(g.home is not null, g.away is not null),
    'gaps', jsonb_build_array(extract(epoch from now() - g.home_seen)::integer, extract(epoch from now() - g.away_seen)::integer), 'seq', g.seq, 'turn', g.turn, 'status', g.status,
    'crowd', (select count(*) from public.live_watchers w where w.game_id = p_id and w.seen_at > now() - interval '30 seconds'),
    'setup', case when p_seq is null then translate(encode(g.setup, 'base64'), E'\n', '') end, 'state', case when p_seq is distinct from g.seq then translate(encode(g.state, 'base64'), E'\n', '') end);
end $$;
-- For the people in the game: who is watching right now.
create or replace function public.live_crowd(p_id uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(w.name order by w.name), '[]') from public.live_watchers w
  where w.game_id = p_id and w.seen_at > now() - interval '30 seconds' and exists (select 1 from public.live_games g where g.id = p_id and auth.uid() in (g.home, g.away)) $$;
-- Everybody in the league may listen to the channel of its games.
create or replace function public.live_viewer(p_topic text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.live_games g join public.league_members m on m.league_id = g.league_id where 'live:' || g.id::text = p_topic and m.user_id = auth.uid()) $$;

do $$ declare f text; begin
  foreach f in array array['live_watch(uuid, integer)', 'live_crowd(uuid)', 'live_viewer(text)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f); execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  if to_regclass('realtime.messages') is null then return; end if;
  drop policy if exists "live game: watch" on realtime.messages;
  create policy "live game: watch" on realtime.messages for select to authenticated using (realtime.messages.extension = 'broadcast' and public.live_viewer((select realtime.topic())));
end $$;
notify pgrst, 'reload schema';
