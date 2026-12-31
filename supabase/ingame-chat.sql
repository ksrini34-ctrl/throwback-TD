-- Chat during an online game: one board per live game, for the two players and everybody from the league who watches.
-- Runs after schema.sql and watch.sql, and can be run again at any time. It only adds: one table and two functions.
--  - Only the two players in the game and the members of its league may read or write.
--  - It keeps the last 100 messages of each game. A person may send 12 a minute, like the league board.
create table if not exists public.live_chat (
  id bigint generated always as identity primary key,
  game_id uuid not null,                  -- no reference on purpose: that would lock the game's row
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null default '',          -- as they were when it was written
  body text not null check (length(body) between 1 and 200),
  at timestamptz not null default now()
);
create index if not exists live_chat_game on public.live_chat (game_id, id);
alter table public.live_chat enable row level security;
revoke all on public.live_chat from anon, authenticated;

-- Your name in this game, or an error when you may not see it.
create or replace function public.live_chat_name(p_id uuid) returns text language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); g public.live_games; n text;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into g from public.live_games where id = p_id;
  select name into n from public.league_members where league_id = g.league_id and user_id = me;
  if n is not null then return n; end if;
  if g.id is not null and me = g.home then return g.home_name; end if;
  if g.id is not null and me = g.away then return g.away_name; end if;
  raise exception 'game_gone' using errcode = 'P0001';
end $$;

-- The messages after p_after (the newest 100 when p_after is 0).
create or replace function public.live_chat_get(p_id uuid, p_after bigint default 0) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.live_chat_name(p_id);
  return jsonb_build_object('msgs', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'you', user_id = auth.uid(), 'body', body, 'at', at) order by id), '[]')
    from (select * from public.live_chat where game_id = p_id and id > coalesce(p_after, 0) order by id desc limit 100) x));
end $$;

-- Write a message. Long text is cut to 200 characters, and control characters become spaces.
create or replace function public.live_chat_say(p_id uuid, p_body text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare n text := public.live_chat_name(p_id); t text := left(btrim(regexp_replace(coalesce(p_body, ''), '[[:cntrl:]]+', ' ', 'g')), 200); k bigint;
begin
  if t = '' then raise exception 'chat_empty' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtext('ichat' || auth.uid()::text));
  if (select count(*) from public.live_chat where user_id = auth.uid() and at > now() - interval '1 minute') >= 12 then raise exception 'chat_fast' using errcode = 'P0001'; end if;
  insert into public.live_chat (game_id, user_id, name, body) values (p_id, auth.uid(), n, t) returning id into k;
  delete from public.live_chat where game_id = p_id and id <= (select id from public.live_chat where game_id = p_id order by id desc offset 100 limit 1);
  return jsonb_build_object('ok', true, 'id', k);
end $$;

do $$ declare f text; begin
  foreach f in array array['live_chat_name(uuid)', 'live_chat_get(uuid, bigint)', 'live_chat_say(uuid, text)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    if f not like 'live_chat_name%' then execute format('grant execute on function public.%s to authenticated', f); end if;
  end loop;
end $$;
notify pgrst, 'reload schema';
