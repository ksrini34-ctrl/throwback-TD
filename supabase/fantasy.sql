-- Fantasy drafts in online leagues. Runs after schema.sql, and can be run again at any time. It only adds one function.
-- A league that waits for its draft has 'fd' in its meta: 1 before the draft, 2 while it is on (js/olfan.js). The next save without it ends that.
-- p_do: {k: 'pick', p, i} a player with pick number i, {k: 'skip', i} whoever is up took too long, {k: 'auto', tid, on} let the computer pick, {k: 'in'} a new
-- manager is here, {k: 'gone', tid} nobody runs that team any more. Only for the commissioner: {k: 'shuf'}, {k: 'order', ids}, {k: 'set', clk, hand},
-- {k: 'start'}, {k: 'pause', on}, {k: 'end'} the computer makes every pick that is left, and 'auto' for somebody else's team.
-- Every device checks again whether it makes sense: whose turn it is, that he is still there, that the time was really up. The time comes from here.
create or replace function public.league_fan(p_id uuid, p_do jsonb, p_rev integer, p_move bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_me(p_id); k text := p_do ->> 'k'; l record; d jsonb; n bigint; t integer; now_ms bigint := floor(extract(epoch from clock_timestamp()) * 1000);
begin
  select rev, meta into l from public.leagues where id = p_id;
  if public.lg_last(p_id) is distinct from p_move or l.rev is distinct from p_rev then return jsonb_build_object('ok', false, 'stale', true); end if;
  if jsonb_typeof(p_do) is distinct from 'object' or k is null or not l.meta ? 'fd' or length(p_do::text) > 400
    or exists (select 1 from jsonb_each_text(p_do) x where x.key in ('p', 'i', 'tid', 'on', 'clk', 'hand') and coalesce(x.value, '') !~ '^[0-9]{1,9}$') then raise exception 'bad_gm' using errcode = 'P0001'; end if;
  t := (p_do ->> 'tid')::integer;
  if k in ('shuf', 'order', 'set', 'start', 'pause', 'end') or k = 'auto' and t is distinct from m.tid then perform public.lg_boss(p_id); end if;
  d := case
    when k = 'pick' and p_do ?& array['p', 'i'] then jsonb_build_object('k', k, 'p', (p_do ->> 'p')::integer, 'i', (p_do ->> 'i')::integer)
    when k = 'skip' and p_do ? 'i' then jsonb_build_object('k', k, 'i', (p_do ->> 'i')::integer)
    when k = 'auto' and p_do ?& array['tid', 'on'] and t between 0 and 31 then jsonb_build_object('k', k, 'tid', t, 'on', least((p_do ->> 'on')::integer, 1))
    when k = 'gone' and t between 0 and 31 and not exists (select 1 from public.league_members where league_id = p_id and tid = t) then jsonb_build_object('k', k, 'tid', t)
    when k = 'set' and p_do ?& array['clk', 'hand'] and (p_do ->> 'clk')::integer between 20 and 600 and (p_do ->> 'hand')::integer between 1 and 60 then jsonb_build_object('k', k, 'clk', (p_do ->> 'clk')::integer, 'hand', (p_do ->> 'hand')::integer)
    when k = 'pause' and p_do ? 'on' then jsonb_build_object('k', k, 'on', least((p_do ->> 'on')::integer, 1))
    when k = 'order' and jsonb_typeof(p_do -> 'ids') = 'array' then jsonb_build_object('k', k, 'ids', p_do -> 'ids')
    when k = 'start' then jsonb_build_object('k', k, 'who', (select jsonb_agg(tid order by tid) from public.league_members where league_id = p_id))
    when k in ('in', 'shuf', 'end') then jsonb_build_object('k', k) end;
  if d is null then raise exception 'bad_gm' using errcode = 'P0001'; end if;
  if (select count(*) from public.league_moves where league_id = p_id) >= 2000 then raise exception 'move_limit' using errcode = 'P0001'; end if;
  if k = 'start' then update public.leagues set meta = jsonb_set(meta, '{fd}', '2') where id = p_id; end if;
  insert into public.league_moves (league_id, kind, a, b, give, get) values (p_id, 'gm', m.tid, 0, '[]', jsonb_build_object('t', 'fan', 'at', now_ms, 'do', d)) returning id into n;
  return jsonb_build_object('ok', true, 'move', n);
end $$;
revoke all on function public.league_fan(uuid, jsonb, integer, bigint) from public, anon, authenticated;
grant execute on function public.league_fan(uuid, jsonb, integer, bigint) to authenticated;
notify pgrst, 'reload schema';
