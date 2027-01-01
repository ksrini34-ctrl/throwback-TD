-- Throwback TD: accounts and cloud saves. Paste into Supabase > SQL Editor and run. Safe to run again.
-- Sign-up, passwords and sessions are handled by Supabase Auth (auth.users). This adds one table: a row for each career.
-- A player can only ever see and change their own rows. Writes go through put_career, so an old copy can never replace a newer one.

create table if not exists public.careers (
  id         uuid primary key,                       -- made on the device, so a repeated upload never makes a second copy
  owner      uuid not null references auth.users (id) on delete cascade,
  rev        integer not null default 1,             -- goes up by one with each upload
  sig        text not null check (length(sig) <= 80), -- checksum of the save, to tell "same" from "changed"
  meta       jsonb not null check (length(meta::text) <= 4000), -- what the career card shows: team, year, record
  data       bytea not null check (octet_length(data) between 20 and 4000000), -- the save itself, gzipped JSON
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.careers alter column data set storage external; -- already compressed
create index if not exists careers_owner on public.careers (owner);

alter table public.careers enable row level security;
revoke all on public.careers from anon, authenticated;
grant select (id, rev, sig, meta, created_at, updated_at), delete on public.careers to authenticated;
drop policy if exists "own careers: read" on public.careers;
drop policy if exists "own careers: delete" on public.careers;
create policy "own careers: read" on public.careers for select to authenticated using (owner = (select auth.uid()));
create policy "own careers: delete" on public.careers for delete to authenticated using (owner = (select auth.uid()));

-- Save a career. p_rev is the version this device last had; 0 means new.
-- Answers {ok:true, rev} or, when another device got there first, {ok:false, rev, sig, meta, updated_at} and changes nothing.
create or replace function public.put_career(p_id uuid, p_rev integer, p_sig text, p_meta jsonb, p_data text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); r public.careers; n integer;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  if p_rev = 0 then
    perform pg_advisory_xact_lock(hashtext(me::text));
    select count(*) into n from public.careers where owner = me and id <> p_id;
    if n >= 12 then raise exception 'career_limit' using errcode = 'P0001'; end if;
    insert into public.careers (id, owner, sig, meta, data) values (p_id, me, p_sig, p_meta, decode(p_data, 'base64'))
      on conflict (id) do nothing returning * into r;
  else
    update public.careers set rev = rev + 1, sig = p_sig, meta = p_meta, data = decode(p_data, 'base64'), updated_at = now()
      where id = p_id and owner = me and rev = p_rev returning * into r;
  end if;
  if r.id is not null then return jsonb_build_object('ok', true, 'rev', r.rev, 'updated_at', r.updated_at); end if;
  select * into r from public.careers where id = p_id and owner = me;
  if r.id is null then return jsonb_build_object('ok', false, 'gone', true); end if;
  return jsonb_build_object('ok', false, 'rev', r.rev, 'sig', r.sig, 'meta', r.meta, 'updated_at', r.updated_at);
end $$;

create or replace function public.get_career(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'rev', rev, 'sig', sig, 'meta', meta, 'updated_at', updated_at, 'data', translate(encode(data, 'base64'), E'\n', ''))
  from public.careers where id = p_id and owner = auth.uid();
$$;

-- A player deletes their own account; the careers go with it. Leagues they run go to the next person in them.
create or replace function public.delete_me()
returns void language plpgsql security definer set search_path = '' as $$
declare x uuid;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  for x in select league_id from public.league_members where user_id = auth.uid() loop perform public.lg_out(x, auth.uid()); end loop;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.put_career(uuid, integer, text, jsonb, text), public.get_career(uuid), public.delete_me() from public, anon;
grant execute on function public.put_career(uuid, integer, text, jsonb, text), public.get_career(uuid), public.delete_me() to authenticated;

-- ==== Online leagues ====
-- A league is one saved season everybody shares. Only its commissioner can replace that save, which is how weeks are simulated.
-- A trade is a small row in league_moves on top of the save: every device adds the moves to the save in the same order and so sees the
-- same league. The next save already holds them, and the rows go away. rev is the version of the save, the highest move id the
-- version of what came after it. Saving and trading both name the two they were looking at and are refused when something newer is there.
-- Nobody reads or writes these tables directly. Everything goes through the functions below, which check who is asking.
create table if not exists public.leagues (
  id uuid primary key,
  code text not null unique,                          -- the invite code, only shown to the commissioner
  name text not null check (length(name) between 1 and 40),
  commish uuid references auth.users (id) on delete set null,
  rev integer not null default 1,
  meta jsonb not null check (length(meta::text) <= 4000),
  data bytea not null check (octet_length(data) between 20 and 6000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.leagues alter column data set storage external;
alter table public.leagues add column if not exists bids integer not null default 0; -- goes up with every offer to a free agent since the last save
create table if not exists public.league_members (
  league_id uuid not null references public.leagues (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  tid integer not null check (tid between 0 and 31),
  name text not null check (length(name) between 1 and 30),
  joined_at timestamptz not null default now(),
  primary key (league_id, user_id), unique (league_id, tid)
);
create index if not exists league_members_user on public.league_members (user_id);
create table if not exists public.league_moves (
  id bigint generated always as identity primary key,
  league_id uuid not null references public.leagues (id) on delete cascade,
  kind text not null check (kind in ('user', 'cpu')), -- a trade between two people, or one with a computer team
  a integer not null, b integer not null,             -- team a sends give and gets get
  give jsonb not null, get jsonb not null,
  at timestamptz not null default now()
);
-- 'result': the game between team a (home) and team b was played; give holds [which game], get the score and the stats. 'rules': get holds {q, diff}.
-- 'gm': something the manager of team a does in the offseason, see league_gm.
alter table public.league_moves drop constraint if exists league_moves_kind_check;
alter table public.league_moves add constraint league_moves_kind_check check (kind in ('user', 'cpu', 'result', 'rules', 'gm'));
create index if not exists league_moves_league on public.league_moves (league_id, id);
-- Offers to free agents. Nobody else sees them: they go to the commissioner's device when it sims that round, and are gone after it.
create table if not exists public.league_bids (
  league_id uuid not null references public.leagues (id) on delete cascade,
  tid integer not null, player integer not null,
  sal numeric(5, 1) not null check (sal between 1.5 and 60), yrs integer not null check (yrs between 1 and 5),
  primary key (league_id, tid, player)
);
alter table public.league_bids enable row level security;
revoke all on public.league_bids from anon, authenticated;
create table if not exists public.league_trades (
  id uuid primary key default gen_random_uuid(),
  league_id uuid not null references public.leagues (id) on delete cascade,
  from_user uuid not null references auth.users (id) on delete cascade,
  to_user uuid not null references auth.users (id) on delete cascade,
  a integer not null, b integer not null,
  give jsonb not null, get jsonb not null,
  status text not null default 'open' check (status in ('open', 'accepted', 'declined', 'withdrawn')),
  at timestamptz not null default now(),
  done_at timestamptz
);
create index if not exists league_trades_league on public.league_trades (league_id, status);
create index if not exists league_trades_from on public.league_trades (from_user);
create index if not exists league_trades_to on public.league_trades (to_user);
-- A game somebody is playing right now, against the computer or live against another person. The device of the team with the ball runs the
-- play and stores the game after it, so there is always one device that may write: the one whose turn it is. The other one only watches.
create table if not exists public.live_games (
  id uuid primary key,
  league_id uuid references public.leagues (id) on delete cascade, -- empty for an exhibition
  slot text check (length(slot) <= 40),               -- which game of the season
  h integer, a integer,                               -- the teams, for a league game
  code text unique,                                   -- the invite code of an exhibition
  maker smallint not null check (maker in (0, 1)),    -- who sets the game up: 0 is the home side, 1 the away side
  home uuid references auth.users (id) on delete set null, -- empty: the computer, or nobody yet
  away uuid references auth.users (id) on delete set null,
  home_name text not null default '', away_name text not null default '',
  live boolean not null,                              -- two people
  meta jsonb not null default '{}' check (length(meta::text) <= 2000),
  setup bytea check (octet_length(setup) <= 400000),  -- both rosters as they were at the kickoff
  state bytea check (octet_length(state) <= 200000),  -- the game after the last play
  brief jsonb check (length(brief::text) <= 300),     -- score and clock, for the others in the league
  seq integer not null default 0,
  turn smallint not null check (turn in (0, 1)),
  status text not null default 'open' check (status in ('open', 'live', 'done')),
  home_seen timestamptz, away_seen timestamptz,
  made_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists live_games_slot on public.live_games (league_id, slot) where league_id is not null;
create index if not exists live_games_home on public.live_games (home);
create index if not exists live_games_away on public.live_games (away);
alter table public.live_games enable row level security;
revoke all on public.live_games from anon, authenticated;
alter table public.leagues enable row level security;
alter table public.league_members enable row level security;
alter table public.league_moves enable row level security;
alter table public.league_trades enable row level security;
revoke all on public.leagues, public.league_members, public.league_moves, public.league_trades from anon, authenticated;

-- Helpers, not callable from outside.
create or replace function public.lg_code() returns text language plpgsql volatile set search_path = '' as $$
declare abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea; s text;
begin
  loop
    b := uuid_send(gen_random_uuid());
    select string_agg(substr(abc, get_byte(b, i) % 32 + 1, 1), '') into s from unnest(array[0, 1, 2, 3, 4, 5, 10, 11]) i;
    if not exists (select 1 from public.leagues where code = s) and not exists (select 1 from public.live_games where code = s) then return s; end if;
  end loop;
end $$;
create or replace function public.lg_name(p text) returns text language sql immutable set search_path = '' as $$
  select coalesce(nullif(left(btrim(regexp_replace(coalesce(p, ''), '[[:cntrl:]<>]', '', 'g')), 30), ''), 'Player') $$;
-- One side of a trade: up to 12 different players (numbers) or picks ("k12").
create or replace function public.lg_side(p jsonb) returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(p) <> 'array' then false else jsonb_array_length(p) <= 12
    and not exists (select 1 from jsonb_array_elements(p) x where not (jsonb_typeof(x) = 'number' and x::text ~ '^[0-9]{1,9}$' or jsonb_typeof(x) = 'string' and x #>> '{}' ~ '^k[0-9]{1,9}$'))
    and (select count(distinct x) = count(*) from jsonb_array_elements(p) x) end $$;
-- Locks the league and answers with the caller's place in it.
create or replace function public.lg_me(p_id uuid) returns public.league_members language plpgsql security definer set search_path = '' as $$
declare m public.league_members;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  perform 1 from public.leagues where id = p_id for update;
  select * into m from public.league_members where league_id = p_id and user_id = auth.uid();
  if m.user_id is null then raise exception 'league_gone' using errcode = 'P0001'; end if;
  return m;
end $$;
create or replace function public.lg_boss(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.lg_me(p_id);
  if not exists (select 1 from public.leagues where id = p_id and commish = auth.uid()) then raise exception 'commish_only' using errcode = 'P0001'; end if;
end $$;
create or replace function public.lg_last(p_id uuid) returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce(max(id), 0) from public.league_moves where league_id = p_id $$;
-- Seconds since the last pick of a draft, or since it started. Empty when there is none going on.
create or replace function public.lg_clock(p_id uuid) returns integer language sql stable security definer set search_path = '' as $$
  select floor(extract(epoch from clock_timestamp() - max(at)))::integer from public.league_moves where league_id = p_id and (kind = 'user' or kind = 'gm' and get ->> 't' in ('start', 'pick', 'skip')) $$;
create or replace function public.lv_here(p_who uuid, p_seen timestamptz) returns boolean language sql stable set search_path = '' as $$
  select p_who is not null and coalesce(p_seen > now() - interval '20 seconds', false) $$;
-- Somebody goes. Their team goes back to the computer, and a league never stays without a commissioner or without people.
create or replace function public.lg_out(p_id uuid, p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare n uuid;
begin
  perform 1 from public.leagues where id = p_id for update;
  update public.league_trades set status = 'withdrawn', done_at = now() where league_id = p_id and status = 'open' and p_user in (from_user, to_user);
  delete from public.league_bids b using public.league_members m where b.league_id = p_id and m.league_id = p_id and m.user_id = p_user and b.tid = m.tid;
  if found then update public.leagues set bids = bids + 1 where id = p_id; end if;
  delete from public.league_members where league_id = p_id and user_id = p_user;
  update public.live_games set home = nullif(home, p_user), away = nullif(away, p_user) where league_id = p_id and p_user in (home, away);
  delete from public.live_games where league_id = p_id and home is null and away is null and status <> 'done';
  select user_id into n from public.league_members where league_id = p_id order by joined_at, user_id limit 1;
  if n is null then delete from public.leagues where id = p_id;
  else update public.leagues set commish = n where id = p_id and (commish = p_user or commish is null); end if;
end $$;

create or replace function public.league_create(p_id uuid, p_name text, p_tid integer, p_who text, p_meta jsonb, p_data text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  if exists (select 1 from public.leagues where id = p_id and commish = me) then return jsonb_build_object('ok', true); end if; -- the first answer got lost
  if (select count(*) from public.leagues where commish = me) >= 3 then raise exception 'league_limit' using errcode = 'P0001'; end if;
  if (select count(*) from public.league_members where user_id = me) >= 10 then raise exception 'join_limit' using errcode = 'P0001'; end if;
  insert into public.leagues (id, code, name, commish, meta, data) values (p_id, public.lg_code(), left(btrim(regexp_replace(p_name, '[[:cntrl:]<>]', '', 'g')), 40), me, p_meta, decode(p_data, 'base64'));
  insert into public.league_members (league_id, user_id, tid, name) values (p_id, me, p_tid, public.lg_name(p_who));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.my_leagues() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'name', l.name, 'meta', l.meta, 'updated_at', l.updated_at, 'tid', m.tid, 'boss', l.commish = m.user_id,
    'people', (select count(*) from public.league_members x where x.league_id = l.id),
    'offers', (select count(*) from public.league_trades t where t.league_id = l.id and t.to_user = m.user_id and t.status = 'open')) order by l.updated_at desc), '[]')
  from public.league_members m join public.leagues l on l.id = m.league_id where m.user_id = auth.uid() $$;

-- What somebody with the code sees before picking a team.
create or replace function public.league_peek(p_code text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare l record;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select id, name, meta into l from public.leagues where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'));
  if l.id is null then return null; end if;
  return jsonb_build_object('id', l.id, 'name', l.name, 'meta', l.meta, 'in', exists (select 1 from public.league_members where league_id = l.id and user_id = auth.uid()),
    'people', (select jsonb_agg(jsonb_build_object('tid', tid, 'name', name) order by joined_at) from public.league_members where league_id = l.id));
end $$;
-- The whole league for somebody with the code, so they can look at a team before they take it over. Reads only.
create or replace function public.league_scout(p_code text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare l record;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select id, rev, data into l from public.leagues where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'));
  if l.id is null then return null; end if;
  return jsonb_build_object('rev', l.rev, 'data', translate(encode(l.data, 'base64'), E'\n', ''),
    'moves', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'a', a, 'b', b, 'give', give, 'get', get) order by id), '[]') from public.league_moves where league_id = l.id));
end $$;
create or replace function public.league_join(p_code text, p_tid integer, p_who text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); x uuid;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  select id into x from public.leagues where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) for update;
  if x is null then raise exception 'bad_code' using errcode = 'P0001'; end if;
  if exists (select 1 from public.league_members where league_id = x and user_id = me) then return jsonb_build_object('ok', true, 'id', x); end if;
  if exists (select 1 from public.league_members where league_id = x and tid = p_tid) then return jsonb_build_object('ok', false, 'taken', true); end if;
  if (select count(*) from public.league_members where user_id = me) >= 10 then raise exception 'join_limit' using errcode = 'P0001'; end if;
  insert into public.league_members (league_id, user_id, tid, name) values (x, me, p_tid, public.lg_name(p_who));
  return jsonb_build_object('ok', true, 'id', x);
end $$;

-- Everything a member's screen needs. The save only comes along when they do not have this version yet, and only the moves after p_move.
drop function if exists public.league_get(uuid, integer);
create or replace function public.league_get(p_id uuid, p_rev integer, p_move bigint default 0) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); l record; d text;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select id, name, code, commish, rev, meta, updated_at into l from public.leagues where id = p_id for share;
  if l.id is null or not exists (select 1 from public.league_members where league_id = p_id and user_id = me) then return jsonb_build_object('gone', true); end if;
  if l.commish is null then -- the commissioner's account is gone
    select user_id into l.commish from public.league_members where league_id = p_id order by joined_at, user_id limit 1; update public.leagues set commish = l.commish where id = p_id;
  end if;
  if p_rev is distinct from l.rev then select translate(encode(data, 'base64'), E'\n', '') into d from public.leagues where id = p_id; end if;
  return jsonb_build_object('id', l.id, 'name', l.name, 'rev', l.rev, 'meta', l.meta, 'updated_at', l.updated_at, 'boss', l.commish = me, 'data', d,
    'code', case when l.commish = me then l.code end,
    'people', (select jsonb_agg(jsonb_build_object('tid', tid, 'name', name, 'you', user_id = me, 'boss', user_id = l.commish) order by joined_at) from public.league_members where league_id = p_id),
    'bids', (select coalesce(jsonb_agg(jsonb_build_object('p', b.player, 'sal', b.sal, 'yrs', b.yrs)), '[]') from public.league_bids b join public.league_members m on m.league_id = b.league_id and m.tid = b.tid where b.league_id = p_id and m.user_id = me),
    'clock', public.lg_clock(p_id),
    'moves', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'a', a, 'b', b, 'give', give, 'get', get) order by id), '[]') from public.league_moves where league_id = p_id and id > coalesce(p_move, 0)),
    'games', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'slot', slot, 'status', status, 'brief', brief, 'mine', coalesce(me in (home, away), false), 'here', jsonb_build_array(public.lv_here(home, home_seen), public.lv_here(away, away_seen))) order by made_at), '[]') from public.live_games where league_id = p_id),
    'trades', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'mine', from_user = me, 'a', a, 'b', b, 'give', give, 'get', get, 'status', status, 'at', at, 'done_at', done_at) order by at desc), '[]')
      from public.league_trades where league_id = p_id and me in (from_user, to_user) and (status = 'open' or done_at > now() - interval '7 days')));
end $$;
-- Quarter length and difficulty for the games people play themselves.
create or replace function public.league_rules(p_id uuid, p_q integer, p_diff integer, p_rev integer) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.lg_boss(p_id);
  if p_q not in (120, 180, 240, 300) or p_diff not between 0 and 4 or p_q is null or p_diff is null then raise exception 'bad_rules' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.leagues where id = p_id and rev = p_rev) then return jsonb_build_object('ok', false, 'stale', true); end if;
  delete from public.league_moves where league_id = p_id and kind = 'rules';
  insert into public.league_moves (league_id, kind, a, b, give, get) values (p_id, 'rules', 0, 0, '[]', jsonb_build_object('q', p_q, 'diff', p_diff));
  return jsonb_build_object('ok', true);
end $$;
-- Games that were started and not finished: the commissioner's device plays them out from where they stand when it sims the week.
create or replace function public.league_live(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.lg_boss(p_id);
  return (select coalesce(jsonb_agg(jsonb_build_object('slot', slot, 'state', translate(encode(state, 'base64'), E'\n', ''))), '[]') from public.live_games where league_id = p_id and status = 'live' and state is not null);
end $$;

-- The commissioner's new save, after simulating. Answers {ok:false} when a trade or another save got in between, and changes nothing.
-- p_bids: how many changes to the offers it had seen, so an offer sent while a round was being simmed is not lost.
drop function if exists public.league_save(uuid, integer, bigint, jsonb, text);
create or replace function public.league_save(p_id uuid, p_rev integer, p_move bigint, p_meta jsonb, p_data text, p_bids integer default 0) returns jsonb language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform public.lg_boss(p_id);
  if public.lg_last(p_id) <> p_move then return jsonb_build_object('ok', false); end if;
  update public.leagues set rev = rev + 1, meta = p_meta, data = decode(p_data, 'base64'), updated_at = now(), bids = 0 where id = p_id and rev = p_rev and bids = coalesce(p_bids, 0) returning rev into n;
  if n is null then return jsonb_build_object('ok', false); end if;
  delete from public.league_moves where league_id = p_id;
  delete from public.live_games where league_id = p_id; -- that week is over
  delete from public.league_bids where league_id = p_id;
  delete from public.league_trades where league_id = p_id and status <> 'open' and done_at < now() - interval '14 days';
  return jsonb_build_object('ok', true, 'rev', n);
end $$;

create or replace function public.league_offer(p_id uuid, p_to integer, p_give jsonb, p_get jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_me(p_id); u uuid; x uuid;
begin
  if not public.lg_side(p_give) or not public.lg_side(p_get) or jsonb_array_length(p_give) + jsonb_array_length(p_get) = 0 then raise exception 'bad_trade' using errcode = 'P0001'; end if;
  select user_id into u from public.league_members where league_id = p_id and tid = p_to and user_id <> m.user_id;
  if u is null then raise exception 'no_owner' using errcode = 'P0001'; end if;
  if (select count(*) from public.league_trades where league_id = p_id and from_user = m.user_id and status = 'open') >= 20 then raise exception 'offer_limit' using errcode = 'P0001'; end if;
  insert into public.league_trades (league_id, from_user, to_user, a, b, give, get) values (p_id, m.user_id, u, m.tid, p_to, p_give, p_get) returning id into x;
  return jsonb_build_object('ok', true, 'id', x);
end $$;
-- p_say: accepted (by the one who got the offer, naming what they were looking at), declined (same person) or withdrawn (the one who made it).
create or replace function public.league_answer(p_trade uuid, p_say text, p_rev integer, p_move bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare t public.league_trades; m public.league_members; n bigint;
begin
  select * into t from public.league_trades where id = p_trade;
  if t.id is null then raise exception 'offer_gone' using errcode = 'P0001'; end if;
  m := public.lg_me(t.league_id); select * into t from public.league_trades where id = p_trade; -- again, now that the league is locked
  if t.status is distinct from 'open' then return jsonb_build_object('ok', false, 'closed', true); end if;
  if p_say not in ('accepted', 'declined', 'withdrawn') or m.user_id <> (case when p_say = 'withdrawn' then t.from_user else t.to_user end) then raise exception 'not_yours' using errcode = 'P0001'; end if;
  if p_say = 'accepted' then
    if public.lg_last(t.league_id) <> p_move or not exists (select 1 from public.leagues where id = t.league_id and rev = p_rev) then return jsonb_build_object('ok', false, 'stale', true); end if;
    insert into public.league_moves (league_id, kind, a, b, give, get) values (t.league_id, 'user', t.a, t.b, t.give, t.get) returning id into n;
  end if;
  update public.league_trades set status = p_say, done_at = now() where id = p_trade;
  return jsonb_build_object('ok', true, 'move', n);
end $$;
-- A trade with a computer team. Every device checks again that the computer would have said yes, so a made-up one is ignored.
create or replace function public.league_cpu(p_id uuid, p_to integer, p_give jsonb, p_get jsonb, p_rev integer, p_move bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_me(p_id); n bigint;
begin
  if not public.lg_side(p_give) or not public.lg_side(p_get) or jsonb_array_length(p_give) + jsonb_array_length(p_get) = 0 or p_to not between 0 and 31 then raise exception 'bad_trade' using errcode = 'P0001'; end if;
  if exists (select 1 from public.league_members where league_id = p_id and tid = p_to) then return jsonb_build_object('ok', false, 'stale', true); end if;
  if public.lg_last(p_id) <> p_move or not exists (select 1 from public.leagues where id = p_id and rev = p_rev) then return jsonb_build_object('ok', false, 'stale', true); end if;
  if (select count(*) from public.league_moves where league_id = p_id) >= 400 then raise exception 'move_limit' using errcode = 'P0001'; end if;
  insert into public.league_moves (league_id, kind, a, b, give, get) values (p_id, 'cpu', m.tid, p_to, p_give, p_get) returning id into n;
  return jsonb_build_object('ok', true, 'move', n);
end $$;

-- What a manager does in the offseason. p_do: {t: 'hand', on} run it yourself or leave it to the computer, {t: 'keep', p, y} a new contract,
-- {t: 'cut', p} release, {t: 'pick', p} draft, {t: 'start'} the commissioner opens the draft, {t: 'skip'} whoever is on the clock took too long.
-- Every device checks again whether it makes sense: that he is on that team, that there is cap room, whose turn it is.
create or replace function public.league_gm(p_id uuid, p_do jsonb, p_rev integer, p_move bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_me(p_id); t text := p_do ->> 't'; l record; d jsonb; n bigint;
begin
  if t = 'start' then perform public.lg_boss(p_id); end if;
  select rev, meta into l from public.leagues where id = p_id;
  if public.lg_last(p_id) <> p_move or l.rev <> p_rev then return jsonb_build_object('ok', false, 'stale', true); end if;
  if t in ('keep', 'cut', 'pick') and coalesce(p_do ->> 'p', '') !~ '^[0-9]{1,9}$' then raise exception 'bad_gm' using errcode = 'P0001'; end if;
  d := case when t = 'hand' and p_do ->> 'on' in ('0', '1') then jsonb_build_object('t', t, 'on', (p_do ->> 'on')::integer)
    when t = 'keep' and p_do ->> 'y' in ('1', '2', '3', '4', '5') then jsonb_build_object('t', t, 'p', (p_do ->> 'p')::integer, 'y', (p_do ->> 'y')::integer)
    when t in ('cut', 'pick') then jsonb_build_object('t', t, 'p', (p_do ->> 'p')::integer)
    when t in ('start', 'skip') then jsonb_build_object('t', t) end;
  if d is null or l.meta ->> 'ph' is distinct from 'off' or (t in ('start', 'pick', 'skip') and l.meta ->> 'stage' is distinct from 'draft') then raise exception 'bad_gm' using errcode = 'P0001'; end if;
  if t = 'skip' and coalesce(public.lg_clock(p_id), 0) < 60 then return jsonb_build_object('ok', false, 'early', true); end if;
  if (select count(*) from public.league_moves where league_id = p_id) >= 700 then raise exception 'move_limit' using errcode = 'P0001'; end if;
  insert into public.league_moves (league_id, kind, a, b, give, get) values (p_id, 'gm', m.tid, 0, '[]', d) returning id into n;
  return jsonb_build_object('ok', true, 'move', n);
end $$;
-- Signing and releasing players outside of the rounds of free agency, all year. p_do: {t: 'sign', p, y} for what he asks, {t: 'drop', p}.
-- The first one to sign him gets him: a second one is told to catch up. Every device checks cap room and roster again.
create or replace function public.league_roster(p_id uuid, p_do jsonb, p_rev integer, p_move bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_me(p_id); t text := p_do ->> 't'; r integer; d jsonb; n bigint;
begin
  select rev into r from public.leagues where id = p_id;
  if public.lg_last(p_id) <> p_move or r <> p_rev then return jsonb_build_object('ok', false, 'stale', true); end if;
  if coalesce(p_do ->> 'p', '') !~ '^[0-9]{1,9}$' then raise exception 'bad_gm' using errcode = 'P0001'; end if;
  d := case when t = 'sign' and p_do ->> 'y' in ('1', '2', '3', '4', '5') then jsonb_build_object('t', t, 'p', (p_do ->> 'p')::integer, 'y', (p_do ->> 'y')::integer)
    when t = 'drop' then jsonb_build_object('t', t, 'p', (p_do ->> 'p')::integer) end;
  if d is null then raise exception 'bad_gm' using errcode = 'P0001'; end if;
  if (select count(*) from public.league_moves where league_id = p_id) >= 700 then raise exception 'move_limit' using errcode = 'P0001'; end if;
  insert into public.league_moves (league_id, kind, a, b, give, get) values (p_id, 'gm', m.tid, 0, '[]', d) returning id into n;
  return jsonb_build_object('ok', true, 'move', n);
end $$;
-- Running your own team: lineup, carries, rest, training, contracts, schemes, coordinators, scouting visits, the stadium (js/olmanage.js has the
-- list). {t: 'set'} is a rule of the league and only for the commissioner. What it says is looked at on every device, so here it only has to be
-- short and plain. Sixty changes a team between two sims, and room is kept for trades.
create or replace function public.league_manage(p_id uuid, p_do jsonb, p_rev integer, p_move bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_me(p_id); t text := p_do ->> 't'; r integer; n bigint; mine integer; total integer;
  kinds constant text[] := array['seat','best','spot','rb','foc','rest','ment','rehab','hurt','talk','deal','tag','blk','prac','sch','hire','ext','visit','tix','name','fix','build','move','pay','set','ir','scout'];
begin
  if jsonb_typeof(p_do) is distinct from 'object' or t is null or not t = any (kinds) or length(p_do::text) > 400 or p_do::text ~ '[<>]' or exists (select 1 from jsonb_each(p_do) x where jsonb_typeof(x.value) in ('object', 'array')) then raise exception 'bad_gm' using errcode = 'P0001'; end if;
  if t = 'set' then perform public.lg_boss(p_id); end if;
  select rev into r from public.leagues where id = p_id;
  if public.lg_last(p_id) <> p_move or r <> p_rev then return jsonb_build_object('ok', false, 'stale', true); end if;
  select count(*) filter (where a = m.tid), count(*) into mine, total from public.league_moves where league_id = p_id and kind = 'gm' and get ->> 't' = any (kinds);
  if mine >= 60 or total >= 300 then raise exception 'manage_limit' using errcode = 'P0001'; end if;
  insert into public.league_moves (league_id, kind, a, b, give, get) values (p_id, 'gm', m.tid, 0, '[]', p_do) returning id into n;
  return jsonb_build_object('ok', true, 'move', n);
end $$;
-- Another name for the league.
create or replace function public.league_rename(p_id uuid, p_name text) returns void language plpgsql security definer set search_path = '' as $$
declare x text := left(btrim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]<>]', '', 'g')), 40);
begin perform public.lg_boss(p_id); if x = '' then raise exception 'bad_name' using errcode = 'P0001'; end if; update public.leagues set name = x where id = p_id; end $$;
-- What only the commissioner may do: force a trade, move players, change ratings, contracts, cap room, scores and teams. p_do says what,
-- {k: 'trade', a, b, give, get} for example; every device checks it again and does it (js/olboss.js). The name and the time come from here.
-- 't' is always 'boss', which none of the other functions let through, so nobody else can send such a move.
create or replace function public.league_commish(p_id uuid, p_do jsonb, p_rev integer, p_move bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members; r integer; n bigint;
begin
  perform public.lg_boss(p_id);
  if jsonb_typeof(p_do) is distinct from 'object' or coalesce(p_do ->> 'k', '') !~ '^[a-z]{2,10}$' or length(p_do::text) > 1500 or p_do::text ~ '[<>]' then raise exception 'bad_gm' using errcode = 'P0001'; end if;
  select rev into r from public.leagues where id = p_id;
  if public.lg_last(p_id) is distinct from p_move or r is distinct from p_rev then return jsonb_build_object('ok', false, 'stale', true); end if;
  if (select count(*) from public.league_moves where league_id = p_id and kind = 'gm' and get ->> 't' = 'boss') >= 200 then raise exception 'commish_limit' using errcode = 'P0001'; end if;
  select * into m from public.league_members where league_id = p_id and user_id = auth.uid();
  insert into public.league_moves (league_id, kind, a, b, give, get) values (p_id, 'gm', m.tid, 0, '[]', jsonb_build_object('t', 'boss', 'by', m.name, 'at', floor(extract(epoch from now()) * 1000)::bigint, 'do', p_do)) returning id into n;
  return jsonb_build_object('ok', true, 'move', n);
end $$;
-- One side of a game between two people goes to the computer, or back (p_on false), so the other one can play it alone. Your own team, or any
-- team when you are the commissioner, which goes in the log. Kept in meta.cpu, {"2026-w3-5-14": [14]}: the next save replaces meta, so it
-- lasts for this week only. Not once the game has started.
create or replace function public.league_cpu_side(p_id uuid, p_slot text, p_tid integer, p_on boolean, p_rev integer, p_move bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_me(p_id); l record; g public.live_games; h integer; a integer; o integer; c jsonb; s smallint;
begin
  if p_tid is distinct from m.tid then perform public.lg_boss(p_id); end if;
  select rev, meta into l from public.leagues where id = p_id;
  if public.lg_last(p_id) is distinct from p_move or l.rev is distinct from p_rev then return jsonb_build_object('ok', false, 'stale', true); end if;
  if p_on is null or p_slot is null or p_slot !~ '^[0-9]{4}-[wp][0-9]{1,2}-[0-9]{1,2}-[0-9]{1,2}$' then raise exception 'bad_game' using errcode = 'P0001'; end if;
  h := split_part(p_slot, '-', 3)::integer; a := split_part(p_slot, '-', 4)::integer; o := case p_tid when h then a when a then h end;
  if o is null or h = a or (select count(*) from public.league_members where league_id = p_id and tid in (h, a)) <> 2 then raise exception 'bad_game' using errcode = 'P0001'; end if;
  select * into g from public.live_games where league_id = p_id and slot = p_slot for update;
  if g.status in ('live', 'done') or exists (select 1 from public.league_moves x where x.league_id = p_id and x.kind = 'result' and x.a = h and x.b = split_part(p_slot, '-', 4)::integer) then raise exception 'cpu_late' using errcode = 'P0001'; end if;
  c := coalesce(l.meta -> 'cpu' -> p_slot, '[]');
  if c @> to_jsonb(p_tid) = p_on then return jsonb_build_object('ok', true); end if;
  select coalesce(jsonb_agg(x), '[]') into c from (select x from jsonb_array_elements(c) x where x <> to_jsonb(p_tid) union all select to_jsonb(p_tid) where p_on) q;
  update public.leagues set meta = jsonb_set(meta || jsonb_build_object('cpu', coalesce(meta -> 'cpu', '{}')), array['cpu', p_slot], c) where id = p_id;
  if g.id is not null then -- somebody waits for the kickoff
    s := case when p_tid = h then 0 else 1 end;
    if p_on and (case s when 0 then g.home_seen else g.away_seen end) > now() - interval '5 seconds' then raise exception 'cpu_wait' using errcode = 'P0001'; end if; -- it may be kicking off right now
    if p_on and (case s when 0 then g.away else g.home end) is not null then -- whoever is there starts against the computer
      update public.live_games set home = case s when 1 then home end, away = case s when 0 then away end, home_name = case s when 1 then home_name else '' end, away_name = case s when 0 then away_name else '' end, live = false, maker = 1 - s, turn = 1 - s where id = g.id;
    else delete from public.live_games where id = g.id; end if;
  end if;
  if p_tid <> m.tid then
    insert into public.league_moves (league_id, kind, a, b, give, get) values (p_id, 'gm', m.tid, 0, '[]', jsonb_build_object('t', 'boss', 'by', m.name, 'at', floor(extract(epoch from now()) * 1000)::bigint, 'do', jsonb_build_object('k', 'cpu', 'slot', p_slot, 'tid', p_tid, 'on', case when p_on then 1 else 0 end)));
  end if;
  return jsonb_build_object('ok', true);
end $$;
-- The commissioner takes back a game of this week so it can be played again: the result, the stored game and a score set for it. Nothing goes in
-- the log (KS's rule). rev goes up, so every device loads the league afresh, and older versions of the game are told to reload.
create or replace function public.league_redo(p_id uuid, p_slot text, p_rev integer, p_move bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r integer; h integer; o integer; n integer; k integer; v constant text := '4.9.1';
begin
  perform public.lg_boss(p_id);
  if p_slot is null or p_slot !~ '^[0-9]{4}-[wp][0-9]{1,2}-[0-9]{1,2}-[0-9]{1,2}$' then raise exception 'bad_game' using errcode = 'P0001'; end if;
  select rev into r from public.leagues where id = p_id for update;
  if public.lg_last(p_id) is distinct from p_move or r is distinct from p_rev then return jsonb_build_object('ok', false, 'stale', true); end if;
  h := split_part(p_slot, '-', 3)::integer; o := split_part(p_slot, '-', 4)::integer;
  delete from public.league_moves where league_id = p_id and (kind = 'result' and league_moves.a = h and league_moves.b = o and give ->> 0 = p_slot
    or kind = 'gm' and get ->> 't' = 'boss' and get -> 'do' ->> 'k' = 'score' and get -> 'do' ->> 'slot' = p_slot);
  get diagnostics n = row_count;
  delete from public.live_games where league_id = p_id and slot = p_slot;
  get diagnostics k = row_count;
  if n + k > 0 then
    update public.leagues set rev = rev + 1, updated_at = now(), meta = case when coalesce(meta ->> 'build', '0.0.0') !~ '^[0-9]{1,4}(\.[0-9]{1,4}){2}$' or string_to_array(coalesce(meta ->> 'build', '0.0.0'), '.')::int[] < string_to_array(v, '.')::int[] then meta || jsonb_build_object('build', v) else meta end where id = p_id;
  end if;
  return jsonb_build_object('ok', true);
end $$;
-- A league from an older version of the game gets the newest rules. Whoever opens it first in the new version calls this, once per league; the version it asks for is fixed here.
create or replace function public.league_up(p_id uuid, p_rev integer, p_move bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_me(p_id); l record; n bigint; v constant text := '4.10.0';
begin
  select rev, meta ->> 'build' as b into l from public.leagues where id = p_id;
  if l.b ~ '^[0-9]{1,4}(\.[0-9]{1,4}){2}$' and string_to_array(l.b, '.')::int[] >= string_to_array(v, '.')::int[] then return jsonb_build_object('ok', false); end if;
  if public.lg_last(p_id) is distinct from p_move or l.rev is distinct from p_rev then return jsonb_build_object('ok', false, 'stale', true); end if;
  update public.leagues set meta = meta || jsonb_build_object('build', v) where id = p_id;
  insert into public.league_moves (league_id, kind, a, b, give, get) values (p_id, 'gm', m.tid, 0, '[]', '{"t": "up", "v": 322}') returning id into n;
  return jsonb_build_object('ok', true, 'move', n);
end $$;
-- An offer to a free agent. Without a salary it is taken back.
create or replace function public.league_bid(p_id uuid, p_player integer, p_sal numeric, p_yrs integer, p_rev integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_me(p_id); l record;
begin
  select rev, meta into l from public.leagues where id = p_id;
  if l.rev is distinct from p_rev then return jsonb_build_object('ok', false, 'stale', true); end if;
  if p_player is null or l.meta ->> 'ph' is distinct from 'off' or coalesce(l.meta ->> 'stage', '') !~ '^fa[123]$' then raise exception 'bad_gm' using errcode = 'P0001'; end if;
  if p_sal is null then delete from public.league_bids where league_id = p_id and tid = m.tid and player = p_player;
  else
    if p_sal not between 1.5 and 60 or p_yrs is null or p_yrs not between 1 and 5 then raise exception 'bad_gm' using errcode = 'P0001'; end if;
    if (select count(*) from public.league_bids where league_id = p_id and tid = m.tid and player <> p_player) >= 25 then raise exception 'bid_limit' using errcode = 'P0001'; end if;
    insert into public.league_bids (league_id, tid, player, sal, yrs) values (p_id, m.tid, p_player, p_sal, p_yrs) on conflict (league_id, tid, player) do update set sal = excluded.sal, yrs = excluded.yrs;
  end if;
  update public.leagues set bids = bids + 1 where id = p_id;
  return jsonb_build_object('ok', true);
end $$;
-- All offers, for the device that sims the round.
create or replace function public.league_market(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.lg_boss(p_id);
  return jsonb_build_object('n', (select bids from public.leagues where id = p_id), 'bids', (select coalesce(jsonb_agg(jsonb_build_object('tid', tid, 'p', player, 'sal', sal, 'yrs', yrs) order by player, tid), '[]') from public.league_bids where league_id = p_id));
end $$;

create or replace function public.league_leave(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform public.lg_me(p_id); perform public.lg_out(p_id, auth.uid()); end $$;
create or replace function public.league_kick(p_id uuid, p_tid integer) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid;
begin perform public.lg_boss(p_id); select user_id into u from public.league_members where league_id = p_id and tid = p_tid and user_id <> auth.uid(); if u is not null then perform public.lg_out(p_id, u); end if; end $$;
create or replace function public.league_newcode(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform public.lg_boss(p_id); update public.leagues set code = public.lg_code() where id = p_id; end $$;
create or replace function public.league_handover(p_id uuid, p_tid integer) returns void language plpgsql security definer set search_path = '' as $$
begin perform public.lg_boss(p_id); update public.leagues set commish = m.user_id from public.league_members m where public.leagues.id = p_id and m.league_id = p_id and m.tid = p_tid; end $$;
create or replace function public.league_delete(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform public.lg_boss(p_id); delete from public.leagues where id = p_id; end $$;

-- ==== League chat ====
-- One message board for each league. Only its members read it or write in it, and it keeps the last 300 messages.
create table if not exists public.league_chat (
  id bigint generated always as identity primary key,
  league_id uuid not null references public.leagues (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  tid integer not null, name text not null,            -- as they were when it was written
  body text not null check (length(body) between 1 and 300),
  at timestamptz not null default now()
);
create index if not exists league_chat_league on public.league_chat (league_id, id);
create index if not exists league_chat_user on public.league_chat (user_id);
alter table public.league_chat enable row level security;
revoke all on public.league_chat from anon, authenticated;
alter table public.league_members add column if not exists chat_seen bigint not null default 0; -- the last message they have read
create or replace function public.lg_in(p_id uuid) returns public.league_members language plpgsql stable security definer set search_path = '' as $$
declare m public.league_members;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into m from public.league_members where league_id = p_id and user_id = auth.uid();
  if m.user_id is null then raise exception 'league_gone' using errcode = 'P0001'; end if;
  return m;
end $$;
-- The messages after p_after, and which ones still exist. p_read: the board is on their screen.
create or replace function public.league_chat_get(p_id uuid, p_after bigint default 0, p_read boolean default false) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_in(p_id); n bigint;
begin
  if p_read then
    select max(id) into n from public.league_chat where league_id = p_id;
    if n > m.chat_seen then update public.league_members set chat_seen = n where league_id = p_id and user_id = m.user_id; m.chat_seen := n; end if;
  end if;
  return jsonb_build_object('seen', m.chat_seen,
    'ids', (select coalesce(jsonb_agg(id order by id), '[]') from (select id from public.league_chat where league_id = p_id order by id desc limit 100) x),
    'msgs', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'tid', tid, 'name', name, 'you', user_id = m.user_id, 'body', body, 'at', at, 'old', at < m.joined_at) order by id), '[]')
      from (select * from public.league_chat where league_id = p_id and id > coalesce(p_after, 0) order by id desc limit 100) x));
end $$;
create or replace function public.league_chat_say(p_id uuid, p_body text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_in(p_id); t text := left(btrim(regexp_replace(coalesce(p_body, ''), '[[:cntrl:]]+', ' ', 'g')), 300); n bigint;
begin
  if t = '' then raise exception 'chat_empty' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('chat' || m.user_id::text));
  if (select count(*) from public.league_chat where user_id = m.user_id and at > now() - interval '1 minute') >= 12 then raise exception 'chat_fast' using errcode = 'P0001'; end if;
  insert into public.league_chat (league_id, user_id, tid, name, body) values (p_id, m.user_id, m.tid, m.name, t) returning id into n;
  delete from public.league_chat where league_id = p_id and id <= (select id from public.league_chat where league_id = p_id order by id desc offset 300 limit 1);
  return jsonb_build_object('ok', true, 'id', n);
end $$;
-- Your own message, or anybody's when you are the commissioner.
create or replace function public.league_chat_drop(p_id uuid, p_msg bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_in(p_id);
begin
  delete from public.league_chat where league_id = p_id and id = p_msg and (user_id = m.user_id or exists (select 1 from public.leagues where id = p_id and commish = m.user_id));
  return jsonb_build_object('ok', true);
end $$;
-- What waits for you in each of your leagues, for the note on the home screen.
create or replace function public.league_news() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'name', l.name, 'tid', m.tid, 'boss', l.commish = m.user_id, 'meta', l.meta - 'rec',
    'people', (select jsonb_agg(jsonb_build_object('tid', x.tid, 'name', x.name)) from public.league_members x where x.league_id = l.id),
    'offers', (select count(*) from public.league_trades t where t.league_id = l.id and t.to_user = m.user_id and t.status = 'open'),
    'chat', (select count(*) from public.league_chat c where c.league_id = l.id and c.id > m.chat_seen and c.user_id <> m.user_id and c.at >= m.joined_at),
    'played', (select coalesce(jsonb_agg(jsonb_build_array(v.a, v.b)), '[]') from public.league_moves v where v.league_id = l.id and v.kind = 'result'),
    'draft', public.lg_clock(l.id) is not null and l.meta ->> 'stage' = 'draft',
    'game', (select jsonb_build_object('status', g.status, 'live', g.live, 'there', case m.user_id when g.home then public.lv_here(g.away, g.away_seen) else public.lv_here(g.home, g.home_seen) end)
      from public.live_games g where g.league_id = l.id and m.user_id in (g.home, g.away) and g.status <> 'done' limit 1)) order by l.updated_at desc), '[]')
  from public.league_members m join public.leagues l on l.id = m.league_id where m.user_id = auth.uid() $$;

-- ==== Live games ====
-- Locks the game and answers with the caller's side.
create or replace function public.lv_seat(p_id uuid) returns smallint language plpgsql security definer set search_path = '' as $$
declare s smallint;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select case auth.uid() when home then 0 when away then 1 end into s from public.live_games where id = p_id for update;
  if s is null then raise exception 'game_gone' using errcode = 'P0001'; end if;
  return s;
end $$;
-- The two people in a game may talk on its channel. Used by the rules on realtime.messages below.
create or replace function public.live_channel(p_topic text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.live_games where 'live:' || id::text = p_topic and auth.uid() in (home, away)) $$;

-- A league game: find it, or start it. Both teams' owners get the same one.
create or replace function public.live_open(p_id uuid, p_league uuid, p_rev integer, p_slot text, p_home integer, p_away integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_me(p_league); g public.live_games; u public.league_members; v public.league_members; s smallint; c jsonb; -- c: the teams the computer runs in this game
begin
  if not exists (select 1 from public.leagues where id = p_league and rev = p_rev) then return jsonb_build_object('ok', false, 'stale', true); end if;
  if p_home = p_away or m.tid not in (p_home, p_away) or least(p_home, p_away) < 0 or greatest(p_home, p_away) > 31 then raise exception 'bad_game' using errcode = 'P0001'; end if;
  if exists (select 1 from public.league_moves where league_id = p_league and kind = 'result' and (m.tid in (a, b))) then return jsonb_build_object('ok', false, 'stale', true); end if;
  select coalesce(meta -> 'cpu' -> p_slot, '[]') into c from public.leagues where id = p_league;
  if c @> to_jsonb(m.tid) then raise exception 'cpu_mine' using errcode = 'P0001'; end if;
  s := case when m.tid = p_home then 0 else 1 end;
  select * into g from public.live_games where league_id = p_league and slot = p_slot for update;
  if g.id is not null then
    if m.user_id in (g.home, g.away) then return jsonb_build_object('ok', true, 'id', g.id); end if;
    if g.status <> 'open' then raise exception 'seat_taken' using errcode = 'P0001'; end if; -- the other side went on against the computer
    delete from public.live_games where id = g.id; -- the team changed hands before the kickoff
  end if;
  select * into u from public.league_members where league_id = p_league and tid = p_home and not c @> to_jsonb(tid); select * into v from public.league_members where league_id = p_league and tid = p_away and not c @> to_jsonb(tid);
  insert into public.live_games (id, league_id, slot, h, a, maker, home, away, home_name, away_name, live, turn)
    values (p_id, p_league, p_slot, p_home, p_away, s, u.user_id, v.user_id, coalesce(u.name, ''), coalesce(v.name, ''), u.user_id is not null and v.user_id is not null, s);
  return jsonb_build_object('ok', true, 'id', p_id);
end $$;

-- An exhibition: one person makes it and shares the code, the other joins with it.
create or replace function public.live_host(p_id uuid, p_who text, p_seat integer, p_meta jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c text;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  select code into c from public.live_games where id = p_id and me in (home, away); if c is not null then return jsonb_build_object('ok', true, 'code', c); end if; -- the first answer got lost
  if p_seat is null or p_seat not in (0, 1) or jsonb_typeof(p_meta) is distinct from 'object' then raise exception 'bad_game' using errcode = 'P0001'; end if;
  delete from public.live_games where league_id is null and (updated_at < now() - interval '3 days' or home is null and away is null or status = 'open' and me = case maker when 0 then home else away end);
  if (select count(*) from public.live_games where league_id is null and me in (home, away) and status <> 'done') >= 5 then raise exception 'game_limit' using errcode = 'P0001'; end if;
  c := public.lg_code();
  insert into public.live_games (id, code, maker, home, away, home_name, away_name, live, turn, meta)
    values (p_id, c, p_seat, case p_seat when 0 then me end, case p_seat when 1 then me end, case p_seat when 0 then public.lg_name(p_who) else '' end, case p_seat when 1 then public.lg_name(p_who) else '' end, true, p_seat, p_meta - 'guest');
  return jsonb_build_object('ok', true, 'code', c);
end $$;
create or replace function public.live_peek(p_code text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare g public.live_games;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into g from public.live_games where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) and league_id is null and status <> 'done';
  if g.id is null then return null; end if;
  return jsonb_build_object('id', g.id, 'meta', g.meta, 'name', case g.maker when 0 then g.home_name else g.away_name end, 'in', coalesce(auth.uid() in (g.home, g.away), false), 'full', g.home is not null and g.away is not null or g.status <> 'open');
end $$;
create or replace function public.live_join(p_code text, p_who text, p_tid integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g public.live_games;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into g from public.live_games where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')) and league_id is null for update;
  if g.id is null then raise exception 'bad_code' using errcode = 'P0001'; end if;
  if me in (g.home, g.away) then return jsonb_build_object('ok', true, 'id', g.id); end if;
  if g.status <> 'open' or g.home is not null and g.away is not null then raise exception 'game_full' using errcode = 'P0001'; end if;
  if p_tid is null or p_tid not between 0 and 31 or to_jsonb(p_tid) = g.meta -> 'mine' then raise exception 'bad_game' using errcode = 'P0001'; end if;
  update public.live_games set home = coalesce(home, me), away = coalesce(away, me), home_name = case when home is null then public.lg_name(p_who) else home_name end, away_name = case when away is null then public.lg_name(p_who) else away_name end,
    meta = meta || jsonb_build_object('guest', p_tid), updated_at = now() where id = g.id;
  return jsonb_build_object('ok', true, 'id', g.id);
end $$;
create or replace function public.live_mine() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'code', code, 'status', status, 'meta', meta, 'brief', brief, 'seat', case auth.uid() when home then 0 else 1 end, 'names', jsonb_build_array(home_name, away_name), 'at', updated_at) order by updated_at desc), '[]')
  from public.live_games where league_id is null and status <> 'done' and auth.uid() in (home, away) and updated_at > now() - interval '3 days' $$;

-- What is going on. Asking also tells the other side that you are here. The setup comes along the first time (no p_seq), the game when it is newer.
create or replace function public.live_get(p_id uuid, p_seq integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare g public.live_games; s smallint;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into g from public.live_games where id = p_id for update;
  s := case auth.uid() when g.home then 0 when g.away then 1 end; if s is null then return jsonb_build_object('gone', true); end if;
  update public.live_games set home_seen = case s when 0 then now() else home_seen end, away_seen = case s when 1 then now() else away_seen end where id = p_id;
  return jsonb_build_object('id', g.id, 'league', g.league_id, 'slot', g.slot, 'h', g.h, 'a', g.a, 'code', g.code, 'maker', g.maker, 'seat', s, 'live', g.live, 'names', jsonb_build_array(g.home_name, g.away_name), 'meta', g.meta,
    'seq', g.seq, 'turn', g.turn, 'status', g.status, 'other', case s when 0 then g.away else g.home end is not null, 'away', extract(epoch from now() - case s when 0 then g.away_seen else g.home_seen end)::integer,
    'setup', case when p_seq is null then translate(encode(g.setup, 'base64'), E'\n', '') end, 'state', case when p_seq is distinct from g.seq then translate(encode(g.state, 'base64'), E'\n', '') end);
end $$;

-- Store the game after a play. Only the side whose turn it is may, and it names who goes next. A finished league game counts for the league.
create or replace function public.live_put(p_id uuid, p_seq integer, p_turn integer, p_state text, p_brief jsonb, p_setup text default null, p_result jsonb default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare g public.live_games; s smallint; x bytea := decode(p_state, 'base64');
begin
  perform 1 from public.leagues where id = (select league_id from public.live_games where id = p_id) for update; -- the league first, as everywhere else
  s := public.lv_seat(p_id); select * into g from public.live_games where id = p_id;
  if p_seq is null or p_seq <= g.seq or g.status = 'done' then return jsonb_build_object('ok', p_seq = g.seq and g.state = x, 'stale', true); end if; -- ok: the first answer got lost
  if g.turn <> s then return jsonb_build_object('ok', false, 'stale', true); end if;
  if x is null or g.setup is null and p_setup is null or p_turn is null or p_turn not in (0, 1) or p_turn <> s and (case p_turn when 0 then g.home else g.away end) is null or length(p_result::text) > 60000 then raise exception 'bad_game' using errcode = 'P0001'; end if;
  update public.live_games set seq = p_seq, turn = p_turn, state = x, brief = p_brief, setup = coalesce(setup, decode(p_setup, 'base64')), status = case when p_result is null then 'live' else 'done' end, updated_at = now(),
    home_seen = case s when 0 then now() else home_seen end, away_seen = case s when 1 then now() else away_seen end where id = p_id;
  if p_result is not null and g.league_id is not null then
    insert into public.league_moves (league_id, kind, a, b, give, get) values (g.league_id, 'result', g.h, g.a, jsonb_build_array(g.slot), p_result);
  end if;
  return jsonb_build_object('ok', true);
end $$;
-- The other side has been gone for a minute: go on against the computer.
create or replace function public.live_alone(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s smallint := public.lv_seat(p_id); g public.live_games;
begin
  select * into g from public.live_games where id = p_id;
  if g.status <> 'live' or (case s when 0 then g.away else g.home end) is not null and (case s when 0 then g.away_seen else g.home_seen end) > now() - interval '60 seconds' then return jsonb_build_object('ok', false); end if;
  update public.live_games set home = case s when 0 then home end, away = case s when 1 then away end, turn = s, live = false where id = p_id;
  return jsonb_build_object('ok', true);
end $$;
-- Out of an exhibition for good. The other side can finish it against the computer.
create or replace function public.live_leave(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare s smallint := public.lv_seat(p_id);
begin
  delete from public.live_games where id = p_id and league_id is null and (status = 'open' and maker = s or case s when 0 then away else home end is null);
  update public.live_games set home = case s when 1 then home end, away = case s when 0 then away end, meta = case status when 'open' then meta - 'guest' else meta end where id = p_id and league_id is null;
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname as n from pg_catalog.pg_proc p join pg_catalog.pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and (p.proname ~ '^(lg|lv|league|live)_' or p.proname = 'my_leagues') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.n !~ '^(lg|lv)_' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
-- The channel two devices use to show each other a play while it runs. What counts is always stored through live_put.
do $$ begin
  if to_regclass('realtime.messages') is null then return; end if;
  drop policy if exists "live game: listen" on realtime.messages; drop policy if exists "live game: send" on realtime.messages;
  create policy "live game: listen" on realtime.messages for select to authenticated using (realtime.messages.extension = 'broadcast' and public.live_channel((select realtime.topic())));
  create policy "live game: send" on realtime.messages for insert to authenticated with check (realtime.messages.extension = 'broadcast' and public.live_channel((select realtime.topic())));
end $$;
notify pgrst, 'reload schema';
