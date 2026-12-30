-- Throwback TD: friends, and invites to leagues and games. Run it after schema.sql, in Supabase > SQL Editor. Safe to run again.
-- It only adds: nothing that is already there changes, so the version of the game that is live keeps working.
-- Nobody reads or writes these tables directly. Everything goes through the functions below, which check who is asking.

-- How other players find somebody. The tag is unique: the username, or for an email account one made from the name other players see.
-- An email address is never shown to anybody and cannot be looked up.
create table if not exists public.players (
  user_id uuid primary key references auth.users (id) on delete cascade,
  tag text not null unique check (tag ~ '^[a-z0-9_-]{3,20}$'),
  name text not null check (length(name) between 1 and 30),
  seen timestamptz                                      -- when their game last asked, only shown to friends
);
-- One row for two people, a is always the lower id. 'asked' by by_user, 'yes' friends, 'no' turned down.
create table if not exists public.friends (
  a uuid not null references auth.users (id) on delete cascade,
  b uuid not null references auth.users (id) on delete cascade,
  by_user uuid not null,
  status text not null default 'asked' check (status in ('asked', 'yes', 'no')),
  at timestamptz not null default now(),
  primary key (a, b), check (a < b)
);
create index if not exists friends_b on public.friends (b);
-- An invite from one friend to another, to a league or to an online exhibition. It goes away with either of them.
create table if not exists public.friend_invites (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references auth.users (id) on delete cascade,
  to_user uuid not null references auth.users (id) on delete cascade,
  league_id uuid references public.leagues (id) on delete cascade,
  game_id uuid references public.live_games (id) on delete cascade,
  at timestamptz not null default now(),
  check ((league_id is null) <> (game_id is null)),
  unique (to_user, league_id), unique (to_user, game_id)
);
create index if not exists friend_invites_from on public.friend_invites (from_user);
create index if not exists friend_invites_league on public.friend_invites (league_id);
create index if not exists friend_invites_game on public.friend_invites (game_id);
alter table public.players enable row level security;
alter table public.friends enable row level security;
alter table public.friend_invites enable row level security;
revoke all on public.players, public.friends, public.friend_invites from anon, authenticated;

-- ---- helpers, not callable from outside ----
create or replace function public.are_friends(p_a uuid, p_b uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.friends where a = least(p_a, p_b) and b = greatest(p_a, p_b) and status = 'yes') $$;
-- The row of one account, made the first time somebody needs it.
create or replace function public.fr_make(p_who uuid) returns public.players language plpgsql security definer set search_path = '' as $$
declare p public.players; u record; x text; base text; n integer := 1; nick text; dom constant text := '@players.throwback-td.invalid';
begin
  select * into p from public.players where user_id = p_who; if p.user_id is not null then return p; end if;
  select id, lower(email) as email, raw_user_meta_data ->> 'name' as nick into u from auth.users where id = p_who; if u.id is null then return null; end if;
  perform pg_advisory_xact_lock(hashtext('players.tag'));
  select * into p from public.players where user_id = p_who; if p.user_id is not null then return p; end if;
  nick := public.lg_name(u.nick);
  if right(u.email, length(dom)) = dom then -- a username account goes by its username, whatever else it says
    base := left(u.email, -length(dom)); if lower(nick) <> base then nick := left(base, 30); end if;
  else base := lower(nick); end if;
  base := left(regexp_replace(base, '[^a-z0-9_-]', '', 'g'), 20); if length(base) < 3 then base := left('player' || base, 20); end if;
  x := base;
  while exists (select 1 from public.players where tag = x) or exists (select 1 from auth.users where email = x || dom and id <> p_who) loop n := n + 1; x := left(base, 20 - length(n::text)) || n; end loop;
  insert into public.players (user_id, tag, name) values (p_who, x, nick) returning * into p;
  return p;
end $$;
create or replace function public.fr_me() returns public.players language plpgsql security definer set search_path = '' as $$
declare p public.players;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  p := public.fr_make(auth.uid()); if p.user_id is null then raise exception 'not signed in' using errcode = '42501'; end if;
  return p;
end $$;

-- ---- what the game calls ----
create or replace function public.my_friend(p_who uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select public.are_friends(auth.uid(), p_who) $$;

-- Everything for the friends page and the notes: friends, requests, invites. Asking also tells your friends that you are here.
create or replace function public.fr_get() returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.players := public.fr_me(); me uuid := m.user_id;
begin
  update public.players set seen = now() where user_id = me and (seen is null or seen < now() - interval '15 seconds');
  delete from public.friend_invites i where i.to_user = me and (exists (select 1 from public.league_members x where x.league_id = i.league_id and x.user_id = me)
    or exists (select 1 from public.live_games g where g.id = i.game_id and (g.status <> 'open' or g.home is not null and g.away is not null or g.updated_at < now() - interval '3 days')));
  return jsonb_build_object('me', jsonb_build_object('tag', m.tag, 'name', m.name),
    'friends', (select coalesce(jsonb_agg(jsonb_build_object('id', p.user_id, 'tag', p.tag, 'name', p.name, 'on', coalesce(p.seen > now() - interval '75 seconds', false)) order by lower(p.name), p.tag), '[]')
      from public.friends f join public.players p on p.user_id = case f.a when me then f.b else f.a end where me in (f.a, f.b) and f.status = 'yes'),
    'asks', (select coalesce(jsonb_agg(jsonb_build_object('id', p.user_id, 'tag', p.tag, 'name', p.name) order by f.at), '[]')
      from public.friends f join public.players p on p.user_id = f.by_user where me in (f.a, f.b) and f.status = 'asked' and f.by_user <> me),
    'sent', (select coalesce(jsonb_agg(jsonb_build_object('id', p.user_id, 'tag', p.tag, 'name', p.name) order by f.at), '[]')
      from public.friends f join public.players p on p.user_id = case f.a when me then f.b else f.a end where me in (f.a, f.b) and f.status = 'asked' and f.by_user = me),
    -- the code comes from the league or the game as it is now, and only while the one who invited may still hand it out
    'invites', (select coalesce(jsonb_agg(x.j order by x.at desc), '[]') from (
      select i.at, jsonb_build_object('id', i.id, 'kind', 'league', 'from', p.name, 'code', l.code, 'name', l.name, 'meta', l.meta - 'rec' - 'vs', 'people', (select count(*) from public.league_members q where q.league_id = l.id)) as j
        from public.friend_invites i join public.players p on p.user_id = i.from_user join public.leagues l on l.id = i.league_id and l.commish = i.from_user where i.to_user = me
      union all select i.at, jsonb_build_object('id', i.id, 'kind', 'game', 'from', p.name, 'code', g.code, 'meta', g.meta, 'here', public.lv_here(i.from_user, case i.from_user when g.home then g.home_seen else g.away_seen end))
        from public.friend_invites i join public.players p on p.user_id = i.from_user join public.live_games g on g.id = i.game_id and i.from_user in (g.home, g.away) where i.to_user = me) x),
    'out', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'to', i.to_user, 'league', i.league_id, 'game', i.game_id, 'name', l.name) order by i.at desc), '[]')
      from public.friend_invites i left join public.leagues l on l.id = i.league_id where i.from_user = me));
end $$;

-- Ask somebody to be friends, by their tag. When they asked you already, you are friends right away.
create or replace function public.fr_ask(p_tag text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.players := public.fr_me(); me uuid := m.user_id; t text := lower(btrim(coalesce(p_tag, ''))); u uuid; p public.players; f public.friends;
begin
  select * into p from public.players where tag = t;
  if p.user_id is null and t ~ '^[a-z0-9_-]{3,20}$' then select id into u from auth.users where email = t || '@players.throwback-td.invalid'; if u is not null then p := public.fr_make(u); end if; end if;
  if p.user_id is null then raise exception 'fr_none' using errcode = 'P0001'; end if;
  if p.user_id = me then raise exception 'fr_self' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('friends' || me::text));
  select * into f from public.friends where a = least(me, p.user_id) and b = greatest(me, p.user_id) for update;
  if f.status = 'yes' or f.status = 'asked' and f.by_user = me then return jsonb_build_object('ok', true, 'now', f.status, 'name', p.name, 'same', true); end if;
  if f.status = 'no' and f.by_user = me and f.at > now() - interval '30 days' then raise exception 'fr_no' using errcode = 'P0001'; end if;
  if (select count(*) from public.friends where me in (a, b) and status = 'yes') >= 100 then raise exception 'fr_full' using errcode = 'P0001'; end if;
  if f.status = 'asked' then update public.friends set status = 'yes', at = now() where a = f.a and b = f.b; return jsonb_build_object('ok', true, 'now', 'yes', 'name', p.name); end if;
  if (select count(*) from public.friends where me in (a, b) and by_user = me and status = 'asked') >= 20 then raise exception 'fr_many' using errcode = 'P0001'; end if;
  insert into public.friends (a, b, by_user) values (least(me, p.user_id), greatest(me, p.user_id), me) on conflict (a, b) do update set by_user = me, status = 'asked', at = now() where public.friends.status = 'no';
  return jsonb_build_object('ok', true, 'now', 'asked', 'name', p.name);
end $$;
-- 'yes' or 'no' to a request you got; 'drop' takes back your own request or ends a friendship, with the open invites between you.
create or replace function public.fr_answer(p_who uuid, p_say text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); f public.friends;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('friends' || me::text));
  select * into f from public.friends where a = least(me, p_who) and b = greatest(me, p_who) for update;
  if p_say in ('yes', 'no') and f.status = 'asked' and f.by_user <> me then
    if p_say = 'yes' and (select count(*) from public.friends where me in (a, b) and status = 'yes') >= 100 then raise exception 'fr_full' using errcode = 'P0001'; end if;
    update public.friends set status = p_say, at = now() where a = f.a and b = f.b;
  elsif p_say = 'drop' and (f.status = 'yes' or f.status = 'asked' and f.by_user = me) then
    delete from public.friends where a = f.a and b = f.b;
    delete from public.friend_invites where from_user = me and to_user = p_who or from_user = p_who and to_user = me;
  else return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true);
end $$;
-- Invite a friend to a league you run, or to an online exhibition you are waiting in.
create or replace function public.fr_invite(p_to uuid, p_league uuid default null, p_game uuid default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if (p_league is null) = (p_game is null) then raise exception 'fr_gone' using errcode = 'P0001'; end if;
  if not public.are_friends(me, p_to) then raise exception 'fr_not' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('invites' || me::text));
  if p_league is not null then
    if not exists (select 1 from public.leagues where id = p_league and commish = me) then raise exception 'commish_only' using errcode = 'P0001'; end if;
    if exists (select 1 from public.league_members where league_id = p_league and user_id = p_to) then return jsonb_build_object('ok', false, 'in', true); end if;
    if (select count(*) from public.league_members where league_id = p_league) >= 32 then raise exception 'fr_noteam' using errcode = 'P0001'; end if;
  elsif not exists (select 1 from public.live_games where id = p_game and league_id is null and status = 'open' and me in (home, away) and (home is null or away is null)) then raise exception 'fr_gone' using errcode = 'P0001'; end if;
  if (select count(*) from public.friend_invites where from_user = me) >= 60 then raise exception 'fr_many' using errcode = 'P0001'; end if;
  delete from public.friend_invites where to_user = p_to and (league_id = p_league or game_id = p_game); -- again, or from the commissioner before you
  insert into public.friend_invites (from_user, to_user, league_id, game_id) values (me, p_to, p_league, p_game);
  return jsonb_build_object('ok', true);
end $$;
-- Turn an invite down, or take yours back.
create or replace function public.fr_uninvite(p_id uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.friend_invites where id = p_id and auth.uid() in (from_user, to_user) $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname as n from pg_catalog.pg_proc p join pg_catalog.pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and (p.proname ~ '^fr_' or p.proname in ('are_friends', 'my_friend')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.n not in ('fr_make', 'fr_me', 'are_friends') then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
-- Everybody who has an account already can be found right away.
do $$ declare u record; begin for u in select id from auth.users where email is not null order by created_at loop perform public.fr_make(u.id); end loop; end $$;
notify pgrst, 'reload schema';
