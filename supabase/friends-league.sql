-- Throwback TD: friend requests to the managers of your online league. Run it after friends.sql, in Supabase > SQL Editor. Safe to run again.
-- It only adds two functions. A league does not say which account a manager is; these find it here, so no user id has to be sent around.

-- How you stand with every other manager: 'none', 'sent' (you asked), 'asked' (they asked you) or 'yes' (friends).
create or replace function public.fr_league(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare m public.league_members := public.lg_in(p_id);
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('tid', x.tid, 's', case when f.status = 'yes' then 'yes' when f.status = 'asked' and f.by_user = m.user_id then 'sent' when f.status = 'asked' then 'asked' else 'none' end)), '[]')
    from public.league_members x left join public.friends f on f.a = least(x.user_id, m.user_id) and f.b = greatest(x.user_id, m.user_id) where x.league_id = p_id and x.user_id <> m.user_id);
end $$;
-- Ask the manager of a team. The rules are those of fr_ask: when they asked you already, you are friends right away.
create or replace function public.fr_league_ask(p_id uuid, p_tid integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.league_members := public.lg_in(p_id); u uuid; p public.players;
begin
  select user_id into u from public.league_members where league_id = p_id and tid = p_tid and user_id <> m.user_id;
  if u is null then raise exception 'no_owner' using errcode = 'P0001'; end if;
  p := public.fr_make(u);
  return public.fr_ask(p.tag);
end $$;
revoke all on function public.fr_league(uuid), public.fr_league_ask(uuid, integer) from public, anon, authenticated;
grant execute on function public.fr_league(uuid), public.fr_league_ask(uuid, integer) to authenticated;
notify pgrst, 'reload schema';
