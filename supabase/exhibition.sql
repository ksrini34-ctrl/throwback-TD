-- Exhibitions with friends: the full setup for an online game, tournaments in one bracket, and friends' results on the challenges.
-- Run it after schema.sql and friends.sql, in Supabase > SQL Editor. Safe to run again.
-- It only adds: nothing that is already there changes, so the version of the game that is live keeps working.
-- Nobody reads or writes these tables directly. Everything goes through the functions below, which check who is asking.

-- ==== one game: joining with everything the guest picks (any team, uniform, starters) ====
create or replace function public.ex_join(p_code text, p_who text, p_tid integer, p_more jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g public.live_games;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into g from public.live_games where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) and league_id is null and not meta ? 'tour' for update;
  if g.id is null then raise exception 'bad_code' using errcode = 'P0001'; end if;
  if me in (g.home, g.away) then return jsonb_build_object('ok', true, 'id', g.id); end if;
  if g.status <> 'open' or g.home is not null and g.away is not null then raise exception 'game_full' using errcode = 'P0001'; end if;
  if p_tid is null or p_tid not between 0 and 199 or to_jsonb(p_tid) = g.meta -> 'mine' or jsonb_typeof(p_more) is distinct from 'object' or length(p_more::text) > 900
    or length((g.meta || jsonb_build_object('guest', p_tid, 'gx', p_more))::text) > 2000 then raise exception 'bad_game' using errcode = 'P0001'; end if;
  update public.live_games set home = coalesce(home, me), away = coalesce(away, me), home_name = case when home is null then public.lg_name(p_who) else home_name end, away_name = case when away is null then public.lg_name(p_who) else away_name end,
    meta = meta || jsonb_build_object('guest', p_tid, 'gx', p_more), updated_at = now() where id = g.id;
  return jsonb_build_object('ok', true, 'id', g.id);
end $$;

-- ==== tournaments ====
create table if not exists public.ex_tours (
  id uuid primary key,
  code text not null unique,
  host uuid not null references auth.users (id) on delete cascade,
  size smallint not null check (size in (4, 8)),
  meta jsonb not null default '{}' check (length(meta::text) <= 2000),
  status text not null default 'open' check (status in ('open', 'live', 'done')),
  games jsonb not null default '[]',                    -- one entry a game: r round, i place in it, h and a teams, sc score, w winner, g its live game
  setup bytea check (octet_length(setup) <= 900000),    -- every roster as it was at the start
  made_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ex_tours_host on public.ex_tours (host);
create table if not exists public.ex_tour_people (
  tour_id uuid not null references public.ex_tours (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default '',
  tid integer not null check (tid between 0 and 199),
  at timestamptz not null default now(),
  primary key (tour_id, user_id), unique (tour_id, tid)
);
create index if not exists ex_tour_people_user on public.ex_tour_people (user_id);
create table if not exists public.ex_tour_invites (
  tour_id uuid not null references public.ex_tours (id) on delete cascade,
  to_user uuid not null references auth.users (id) on delete cascade,
  from_user uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (tour_id, to_user)
);
create index if not exists ex_tour_invites_to on public.ex_tour_invites (to_user);
create index if not exists ex_tour_invites_from on public.ex_tour_invites (from_user);
alter table public.ex_tours enable row level security;
alter table public.ex_tour_people enable row level security;
alter table public.ex_tour_invites enable row level security;
revoke all on public.ex_tours, public.ex_tour_people, public.ex_tour_invites from anon, authenticated;

-- ---- helpers, not callable from outside ----
create or replace function public.ext_code(p_code text) returns public.ex_tours language sql stable security definer set search_path = '' as $$
  select * from public.ex_tours where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) $$;
-- The tournament, locked, for somebody who is in it.
create or replace function public.ext_mine(p_id uuid) returns public.ex_tours language plpgsql security definer set search_path = '' as $$
declare t public.ex_tours;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into t from public.ex_tours where id = p_id for update;
  if t.id is null or not exists (select 1 from public.ex_tour_people where tour_id = p_id and user_id = auth.uid()) then raise exception 'tour_gone' using errcode = 'P0001'; end if;
  return t;
end $$;
-- Take in the games that are over, and draw the next round when a round is done. Winners meet first against last, like the bracket on one device.
create or replace function public.ext_sync(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare t public.ex_tours; g public.live_games; x jsonb; a jsonb := '[]'; r integer; n integer; w integer[];
begin
  select * into t from public.ex_tours where id = p_id for update; if t.status <> 'live' then return; end if;
  for x in select e from jsonb_array_elements(t.games) with ordinality q(e, o) order by o loop
    if x ->> 'w' is null and x ->> 'g' is not null then
      select * into g from public.live_games where id = (x ->> 'g')::uuid;
      if g.id is null then x := x - 'g';
      elsif g.status = 'done' then
        if (g.brief #>> '{sc,0}')::numeric = (g.brief #>> '{sc,1}')::numeric then x := x - 'g'; -- it cannot end level; if it did, it is played again
        else x := x || jsonb_build_object('sc', g.brief -> 'sc', 'w', case when (g.brief #>> '{sc,0}')::numeric > (g.brief #>> '{sc,1}')::numeric then x -> 'h' else x -> 'a' end); end if;
      end if;
    end if;
    a := a || jsonb_build_array(x);
  end loop;
  r := (a -> -1 ->> 'r')::integer;
  select count(*), array_agg((e ->> 'w')::integer order by (e ->> 'i')::integer) into n, w from jsonb_array_elements(a) e where (e ->> 'r')::integer = r;
  if array_position(w, null) is null then
    if n = 1 then t.status := 'done';
    else for k in 1 .. n / 2 loop a := a || jsonb_build_array(jsonb_build_object('r', r + 1, 'i', k - 1, 'h', w[k], 'a', w[n + 1 - k])); end loop; end if;
  end if;
  if a is distinct from t.games or t.status = 'done' then update public.ex_tours set games = a, status = t.status, updated_at = now() where id = p_id; end if;
end $$;
create or replace function public.ext_say(p_id uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'code', t.code, 'size', t.size, 'meta', t.meta, 'status', t.status, 'boss', t.host = auth.uid(),
    'people', (select coalesce(jsonb_agg(jsonb_build_object('tid', p.tid, 'name', p.name, 'you', p.user_id = auth.uid(), 'host', p.user_id = t.host, 'id', p.user_id) order by p.at, p.tid), '[]') from public.ex_tour_people p where p.tour_id = t.id),
    'invited', (select coalesce(jsonb_agg(i.to_user), '[]') from public.ex_tour_invites i where i.tour_id = t.id and i.from_user = auth.uid()),
    'games', (select coalesce(jsonb_agg(e || case when g.id is null or e ->> 'w' is not null then '{}' else jsonb_build_object('st', g.status, 'brief', g.brief, 'here', jsonb_build_array(public.lv_here(g.home, g.home_seen), public.lv_here(g.away, g.away_seen))) end order by o), '[]')
      from jsonb_array_elements(t.games) with ordinality q(e, o) left join public.live_games g on g.id = (e ->> 'g')::uuid))
  from public.ex_tours t where t.id = p_id $$;

-- ---- what the game calls ----
create or replace function public.ex_tour_new(p_id uuid, p_who text, p_tid integer, p_size integer, p_meta jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c text;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  if exists (select 1 from public.ex_tours where id = p_id and host = me) then return public.ext_say(p_id); end if; -- the first answer got lost
  if p_size is null or p_size not in (4, 8) or p_tid is null or p_tid not between 0 and 199 or jsonb_typeof(p_meta) is distinct from 'object' then raise exception 'bad_game' using errcode = 'P0001'; end if;
  delete from public.ex_tours where updated_at < now() - interval '30 days';
  if (select count(*) from public.ex_tours where host = me and status <> 'done') >= 5 then raise exception 'tour_limit' using errcode = 'P0001'; end if;
  loop c := public.lg_code(); exit when not exists (select 1 from public.ex_tours where code = c); end loop;
  insert into public.ex_tours (id, code, host, size, meta) values (p_id, c, me, p_size, p_meta);
  insert into public.ex_tour_people (tour_id, user_id, name, tid) values (p_id, me, public.lg_name(p_who), p_tid);
  return public.ext_say(p_id);
end $$;
create or replace function public.ex_tour_peek(p_code text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare t public.ex_tours := public.ext_code(p_code);
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if t.id is null then return null; end if;
  return jsonb_build_object('id', t.id, 'meta', t.meta, 'size', t.size, 'open', t.status = 'open', 'in', exists (select 1 from public.ex_tour_people where tour_id = t.id and user_id = auth.uid()),
    'people', (select coalesce(jsonb_agg(jsonb_build_object('tid', tid, 'name', name) order by at), '[]') from public.ex_tour_people where tour_id = t.id));
end $$;
-- Join, or change your team before the start.
create or replace function public.ex_tour_join(p_code text, p_who text, p_tid integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); t public.ex_tours := public.ext_code(p_code);
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into t from public.ex_tours where id = t.id for update;
  if t.id is null then raise exception 'bad_code' using errcode = 'P0001'; end if;
  if t.status <> 'open' then
    if exists (select 1 from public.ex_tour_people where tour_id = t.id and user_id = me) then return public.ext_say(t.id); end if; raise exception 'tour_on' using errcode = 'P0001';
  end if;
  if p_tid is null or p_tid not between 0 and 199 then raise exception 'bad_game' using errcode = 'P0001'; end if;
  if exists (select 1 from public.ex_tour_people where tour_id = t.id and tid = p_tid and user_id <> me) then raise exception 'team_taken' using errcode = 'P0001'; end if;
  if (select count(*) from public.ex_tour_people where tour_id = t.id and user_id <> me) >= t.size then raise exception 'tour_full' using errcode = 'P0001'; end if;
  insert into public.ex_tour_people (tour_id, user_id, name, tid) values (t.id, me, public.lg_name(p_who), p_tid) on conflict (tour_id, user_id) do update set tid = excluded.tid, name = excluded.name;
  delete from public.ex_tour_invites where tour_id = t.id and to_user = me; update public.ex_tours set updated_at = now() where id = t.id;
  return public.ext_say(t.id);
end $$;
create or replace function public.ex_tour_get(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.ext_mine(p_id); perform public.ext_sync(p_id); return public.ext_say(p_id);
end $$;
-- The host starts it: the teams in bracket order, everybody who joined among them, and all the rosters.
create or replace function public.ex_tour_start(p_id uuid, p_teams jsonb, p_setup text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare t public.ex_tours := public.ext_mine(p_id); a jsonb := '[]'; seeds integer[];
begin
  if jsonb_typeof(p_teams) = 'array' then select array_agg(x::integer order by o) into seeds from jsonb_array_elements_text(p_teams) with ordinality q(x, o); end if;
  if t.host <> auth.uid() then raise exception 'host_only' using errcode = 'P0001'; end if;
  if t.status <> 'open' then return public.ext_say(p_id); end if;
  if cardinality(seeds) is distinct from t.size::integer or (select count(distinct x) from unnest(seeds) x where x between 0 and 199) <> t.size or p_setup is null then raise exception 'bad_game' using errcode = 'P0001'; end if;
  if exists (select 1 from public.ex_tour_people where tour_id = p_id and tid <> all (seeds)) then return public.ext_say(p_id) || '{"again":true}'::jsonb; end if; -- somebody joined or changed teams a moment ago
  for k in 1 .. t.size / 2 loop a := a || jsonb_build_array(jsonb_build_object('r', 0, 'i', k - 1, 'h', seeds[k], 'a', seeds[t.size + 1 - k])); end loop;
  update public.ex_tours set status = 'live', games = a, setup = decode(p_setup, 'base64'), updated_at = now() where id = p_id; delete from public.ex_tour_invites where tour_id = p_id;
  return public.ext_say(p_id);
end $$;
create or replace function public.ex_tour_setup(p_id uuid) returns text language plpgsql security definer set search_path = '' as $$
declare t public.ex_tours := public.ext_mine(p_id);
begin return translate(encode(t.setup, 'base64'), E'\n', ''); end $$;
-- Go to your game. The first one there opens it; without a second person in it, it is a game against the computer.
create or replace function public.ex_tour_open(p_id uuid, p_game uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); t public.ex_tours := public.ext_mine(p_id); m public.ex_tour_people; o public.ex_tour_people; g public.live_games; x jsonb; k integer; s smallint; c text;
begin
  perform public.ext_sync(p_id); select * into t from public.ex_tours where id = p_id; select * into m from public.ex_tour_people where tour_id = p_id and user_id = me;
  select e, n - 1 into x, k from jsonb_array_elements(t.games) with ordinality q(e, n) where e ->> 'w' is null and m.tid in ((e ->> 'h')::integer, (e ->> 'a')::integer) limit 1;
  if x is null then return jsonb_build_object('ok', false); end if;
  s := case when m.tid = (x ->> 'h')::integer then 0 else 1 end;
  select * into o from public.ex_tour_people where tour_id = p_id and tid = (case s when 0 then x ->> 'a' else x ->> 'h' end)::integer;
  if x ->> 'g' is not null then
    select * into g from public.live_games where id = (x ->> 'g')::uuid for update;
    if me in (g.home, g.away) and (g.status <> 'open' or g.live = (o.user_id is not null)) then return jsonb_build_object('ok', true, 'id', g.id); end if;
    if g.status <> 'open' then raise exception 'seat_taken' using errcode = 'P0001'; end if; -- the other side went on against the computer
    delete from public.live_games where id = g.id;
  end if;
  loop c := public.lg_code(); exit when not exists (select 1 from public.ex_tours where code = c); end loop;
  insert into public.live_games (id, code, maker, home, away, home_name, away_name, live, turn, meta) values (p_game, c, s, case s when 0 then me else o.user_id end, case s when 1 then me else o.user_id end,
    case s when 0 then m.name else coalesce(o.name, '') end, case s when 1 then m.name else coalesce(o.name, '') end, o.user_id is not null, s,
    (t.meta - 'mv') || jsonb_build_object('tour', p_id, 'left', t.size >> (x ->> 'r')::integer, 'mine', m.tid, 'guest', case s when 0 then x -> 'a' else x -> 'h' end));
  update public.ex_tours set games = jsonb_set(games, array[k::text], x || jsonb_build_object('g', p_game)), updated_at = now() where id = p_id;
  return jsonb_build_object('ok', true, 'id', p_game);
end $$;
-- The computer plays a game: two computer teams for anybody, a game with people in it only for the host, and not while somebody is in it.
create or replace function public.ex_tour_sim(p_id uuid, p_r integer, p_i integer, p_score jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare t public.ex_tours := public.ext_mine(p_id); x jsonb; k integer; n integer; g public.live_games; sc integer[];
begin
  if jsonb_typeof(p_score) = 'array' then sc := array[(p_score ->> 0)::integer, (p_score ->> 1)::integer]; end if;
  perform public.ext_sync(p_id); select * into t from public.ex_tours where id = p_id;
  select e, o - 1 into x, k from jsonb_array_elements(t.games) with ordinality q(e, o) where (e ->> 'r')::integer = p_r and (e ->> 'i')::integer = p_i;
  if x is null or x ->> 'w' is not null then return public.ext_say(p_id); end if;
  if cardinality(sc) is distinct from 2 or sc[1] is null or sc[2] is null or sc[1] = sc[2] or least(sc[1], sc[2]) < 0 or greatest(sc[1], sc[2]) > 200 then raise exception 'bad_game' using errcode = 'P0001'; end if;
  select count(*) into n from public.ex_tour_people where tour_id = p_id and tid in ((x ->> 'h')::integer, (x ->> 'a')::integer);
  if n > 0 and t.host <> auth.uid() then raise exception 'host_only' using errcode = 'P0001'; end if;
  if x ->> 'g' is not null then
    select * into g from public.live_games where id = (x ->> 'g')::uuid for update;
    if g.home is distinct from auth.uid() and public.lv_here(g.home, g.home_seen) or g.away is distinct from auth.uid() and public.lv_here(g.away, g.away_seen) then raise exception 'tour_busy' using errcode = 'P0001'; end if;
    delete from public.live_games where id = g.id; x := x - 'g';
  end if;
  update public.ex_tours set games = jsonb_set(games, array[k::text], x || jsonb_build_object('sc', to_jsonb(sc), 'w', case when sc[1] > sc[2] then x -> 'h' else x -> 'a' end, 'sim', 1)), updated_at = now() where id = p_id;
  perform public.ext_sync(p_id); return public.ext_say(p_id);
end $$;
-- Out of a tournament. The computer takes the team over, the longest member becomes the host, and it goes away with the last one.
create or replace function public.ex_tour_leave(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare t public.ex_tours := public.ext_mine(p_id); h uuid;
begin
  update public.live_games set home = nullif(home, auth.uid()), away = nullif(away, auth.uid()) where league_id is null and meta ->> 'tour' = p_id::text and auth.uid() in (home, away) and status <> 'done';
  delete from public.live_games where league_id is null and meta ->> 'tour' = p_id::text and (home is null and away is null or status = 'open') and status <> 'done';
  delete from public.ex_tour_people where tour_id = p_id and user_id = auth.uid(); delete from public.ex_tour_invites where tour_id = p_id and from_user = auth.uid();
  select user_id into h from public.ex_tour_people where tour_id = p_id order by at limit 1;
  if h is null or t.host = auth.uid() and t.status = 'open' then delete from public.ex_tours where id = p_id; elsif t.host = auth.uid() then update public.ex_tours set host = h where id = p_id; end if;
end $$;
-- Your tournaments of the last 30 days and the invites you have. 'wait': somebody is in your game now, waiting for you.
create or replace function public.ex_tour_list() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  return jsonb_build_object('tours', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'code', t.code, 'size', t.size, 'meta', t.meta, 'status', t.status, 'boss', t.host = me, 'tid', p.tid, 'people', (select count(*) from public.ex_tour_people q where q.tour_id = t.id),
      'left', case when t.status = 'open' then t.size else t.size >> (t.games -> -1 ->> 'r')::integer end, 'won', case when t.status = 'done' then (t.games -> -1 ->> 'w')::integer end,
      'up', t.status = 'live' and exists (select 1 from jsonb_array_elements(t.games) e where e ->> 'w' is null and p.tid in ((e ->> 'h')::integer, (e ->> 'a')::integer)),
      'wait', (select case when g.home = me then g.away_name else g.home_name end from jsonb_array_elements(t.games) e join public.live_games g on g.id = (e ->> 'g')::uuid
        where e ->> 'w' is null and me in (g.home, g.away) and g.status <> 'done' and case when g.home = me then public.lv_here(g.away, g.away_seen) else public.lv_here(g.home, g.home_seen) end limit 1)) order by t.status = 'done', t.updated_at desc), '[]')
      from public.ex_tour_people p join public.ex_tours t on t.id = p.tour_id where p.user_id = me and t.updated_at > now() - interval '30 days'),
    'invites', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'kind', 'tour', 'from', f.name, 'code', t.code, 'meta', t.meta, 'size', t.size, 'people', (select count(*) from public.ex_tour_people q where q.tour_id = t.id)) order by i.at desc), '[]')
      from public.ex_tour_invites i join public.ex_tours t on t.id = i.tour_id and t.status = 'open' join public.players f on f.user_id = i.from_user
      where i.to_user = me and public.are_friends(me, i.from_user) and exists (select 1 from public.ex_tour_people q where q.tour_id = t.id and q.user_id = i.from_user)));
end $$;
create or replace function public.ex_tour_invite(p_id uuid, p_to uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare t public.ex_tours := public.ext_mine(p_id);
begin
  if t.status <> 'open' then raise exception 'tour_on' using errcode = 'P0001'; end if;
  if not public.are_friends(auth.uid(), p_to) then raise exception 'fr_not' using errcode = 'P0001'; end if;
  perform public.fr_me();
  if not exists (select 1 from public.ex_tour_people where tour_id = p_id and user_id = p_to) then insert into public.ex_tour_invites (tour_id, to_user, from_user) values (p_id, p_to, auth.uid()) on conflict (tour_id, to_user) do nothing; end if;
  return public.ext_say(p_id);
end $$;
create or replace function public.ex_tour_no(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  delete from public.ex_tour_invites where tour_id = p_id and to_user = auth.uid();
end $$;

-- ==== results on the exhibition challenges, seen by you and your accepted friends ====
create table if not exists public.ex_results (
  user_id uuid not null references auth.users (id) on delete cascade,
  ch text not null check (ch ~ '^[a-zA-Z0-9:_&-]{1,40}$'),   -- a challenge, or t:league:team for titles won in the playoff run
  s smallint not null default 0 check (s between 0 and 7),   -- the three stars, one bit each
  d smallint not null default -1 check (d between -1 and 9), -- the hardest difficulty it was done on
  n integer not null default 0 check (n between 0 and 99999), -- attempts, or titles
  us smallint, them smallint,                                -- the best result
  bs smallint not null default 0,                            -- how many stars that result was worth
  primary key (user_id, ch)
);
alter table public.ex_results enable row level security;
revoke all on public.ex_results from anon, authenticated;
create or replace function public.ex_board() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', w.id, 'me', w.id = me, 'name', p.name, 'c', (select coalesce(jsonb_object_agg(r.ch, jsonb_build_array(r.s, r.d, r.n, r.us, r.them, r.bs)), '{}') from public.ex_results r where r.user_id = w.id)) order by p.name), '[]')
    from (select me as id union select case when f.a = me then f.b else f.a end from public.friends f where me in (f.a, f.b) and f.status = 'yes') w left join public.players p on p.user_id = w.id);
end $$;
-- Stars add up and never go away, so sending twice, or from two devices, changes nothing.
create or replace function public.ex_put(p_rows jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if jsonb_typeof(p_rows) is distinct from 'object' or length(p_rows::text) > 40000 then raise exception 'bad_game' using errcode = 'P0001'; end if;
  insert into public.ex_results as x (user_id, ch, s, d, n, us, them, bs)
    select auth.uid(), k, coalesce((v ->> 0)::smallint, 0), coalesce((v ->> 1)::smallint, -1), coalesce((v ->> 2)::integer, 0), (v ->> 3)::smallint, (v ->> 4)::smallint, coalesce((v ->> 5)::smallint, 0) from jsonb_each(p_rows) e(k, v) order by k
  on conflict (user_id, ch) do update set s = x.s | excluded.s, d = greatest(x.d, excluded.d), n = greatest(x.n, excluded.n),
    (us, them, bs) = (select b.us, b.them, b.bs from (values (x.us, x.them, x.bs), (excluded.us, excluded.them, excluded.bs)) b(us, them, bs) order by b.us is null, b.bs desc, b.us - b.them desc limit 1);
  delete from public.ex_results where user_id = auth.uid() and (select count(*) from public.ex_results where user_id = auth.uid()) > 500 and s = 0;
  return public.ex_board();
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname as n from pg_catalog.pg_proc p join pg_catalog.pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname ~ '^(ex|ext)_' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.n ~ '^ex_' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
notify pgrst, 'reload schema';
