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

-- A player deletes their own account; the careers go with it.
create or replace function public.delete_me()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.put_career(uuid, integer, text, jsonb, text), public.get_career(uuid), public.delete_me() from public, anon;
grant execute on function public.put_career(uuid, integer, text, jsonb, text), public.get_career(uuid), public.delete_me() to authenticated;
notify pgrst, 'reload schema';
