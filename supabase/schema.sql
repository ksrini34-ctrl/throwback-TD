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
create index if not exists league_moves_league on public.league_moves (league_id, id);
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
    if not exists (select 1 from public.leagues where code = s) then return s; end if;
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
-- Somebody goes. Their team goes back to the computer, and a league never stays without a commissioner or without people.
create or replace function public.lg_out(p_id uuid, p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare n uuid;
begin
  perform 1 from public.leagues where id = p_id for update;
  update public.league_trades set status = 'withdrawn', done_at = now() where league_id = p_id and status = 'open' and p_user in (from_user, to_user);
  delete from public.league_members where league_id = p_id and user_id = p_user;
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

-- Everything a member's screen needs. The save itself only comes along when they do not have this version yet.
create or replace function public.league_get(p_id uuid, p_rev integer) returns jsonb language plpgsql security definer set search_path = '' as $$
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
    'moves', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'a', a, 'b', b, 'give', give, 'get', get) order by id), '[]') from public.league_moves where league_id = p_id),
    'trades', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'mine', from_user = me, 'a', a, 'b', b, 'give', give, 'get', get, 'status', status, 'at', at, 'done_at', done_at) order by at desc), '[]')
      from public.league_trades where league_id = p_id and me in (from_user, to_user) and (status = 'open' or done_at > now() - interval '7 days')));
end $$;

-- The commissioner's new save, after simulating. Answers {ok:false} when a trade or another save got in between, and changes nothing.
create or replace function public.league_save(p_id uuid, p_rev integer, p_move bigint, p_meta jsonb, p_data text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform public.lg_boss(p_id);
  if public.lg_last(p_id) <> p_move then return jsonb_build_object('ok', false); end if;
  update public.leagues set rev = rev + 1, meta = p_meta, data = decode(p_data, 'base64'), updated_at = now() where id = p_id and rev = p_rev returning rev into n;
  if n is null then return jsonb_build_object('ok', false); end if;
  delete from public.league_moves where league_id = p_id;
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

do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig, p.proname as n from pg_catalog.pg_proc p join pg_catalog.pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and (p.proname like 'lg\_%' or p.proname like 'league\_%' or p.proname = 'my_leagues') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.n not like 'lg\_%' then execute format('grant execute on function %s to authenticated', f.sig); end if;
  end loop;
end $$;
notify pgrst, 'reload schema';
