-- Commissioner powers during an online fantasy draft (js/olfan.js): pick for a team, more time, take a pick back, swap picks, start over.
-- Only adds a function: league_fan stays as it is. Run after fantasy.sql.
create or replace function public.league_fan_boss(p_id uuid, p_do jsonb, p_rev integer, p_move bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_me(p_id); k text := p_do ->> 'k'; l record; d jsonb; n bigint; now_ms bigint := floor(extract(epoch from clock_timestamp()) * 1000);
begin
  perform public.lg_boss(p_id);
  select rev, meta into l from public.leagues where id = p_id;
  if public.lg_last(p_id) is distinct from p_move or l.rev is distinct from p_rev then return jsonb_build_object('ok', false, 'stale', true); end if;
  if jsonb_typeof(p_do) is distinct from 'object' or k is null or not l.meta ? 'fd' or length(p_do::text) > 200
    or exists (select 1 from jsonb_each_text(p_do) x where x.key in ('p', 'i', 'a', 'b', 'add') and coalesce(x.value, '') !~ '^[0-9]{1,9}$') then raise exception 'bad_gm' using errcode = 'P0001'; end if;
  d := case
    when k = 'force' and p_do ? 'i' then jsonb_strip_nulls(jsonb_build_object('k', k, 'i', (p_do ->> 'i')::integer, 'p', (p_do ->> 'p')::integer))
    when k = 'time' and p_do ?& array['i', 'add'] and (p_do ->> 'add')::integer between 1 and 600 then jsonb_build_object('k', k, 'i', (p_do ->> 'i')::integer, 'add', (p_do ->> 'add')::integer)
    when k = 'swap' and p_do ?& array['a', 'b'] then jsonb_build_object('k', k, 'a', (p_do ->> 'a')::integer, 'b', (p_do ->> 'b')::integer)
    when k in ('undo', 'restart') then jsonb_build_object('k', k) end;
  if d is null then raise exception 'bad_gm' using errcode = 'P0001'; end if;
  if (select count(*) from public.league_moves where league_id = p_id) >= 2000 then raise exception 'move_limit' using errcode = 'P0001'; end if;
  if k = 'restart' then update public.leagues set meta = jsonb_set(meta, '{fd}', '1') where id = p_id; end if;
  insert into public.league_moves (league_id, kind, a, b, give, get) values (p_id, 'gm', m.tid, 0, '[]', jsonb_build_object('t', 'fan', 'at', now_ms, 'do', d)) returning id into n;
  return jsonb_build_object('ok', true, 'move', n);
end $$;
revoke all on function public.league_fan_boss(uuid, jsonb, integer, bigint) from public, anon, authenticated;
grant execute on function public.league_fan_boss(uuid, jsonb, integer, bigint) to authenticated;
notify pgrst, 'reload schema';
