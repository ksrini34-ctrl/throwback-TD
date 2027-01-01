-- The computer plays one side of a game between two people (js/olcpu.js). The same two functions as in schema.sql, to run by themselves.
begin;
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
revoke all on function public.league_cpu_side(uuid, text, integer, boolean, integer, bigint) from public, anon, authenticated; grant execute on function public.league_cpu_side(uuid, text, integer, boolean, integer, bigint) to authenticated;
commit;
notify pgrst, 'reload schema';
