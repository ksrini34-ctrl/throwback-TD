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
revoke all on function public.league_redo(uuid, text, integer, bigint) from public, anon;
grant execute on function public.league_redo(uuid, text, integer, bigint) to authenticated;
notify pgrst, 'reload schema';
