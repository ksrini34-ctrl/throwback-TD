-- Additive migration for 3.22. Apply AFTER friends.sql. No direct client table access.
begin;
create table if not exists public.friend_messages (
  id bigint generated always as identity primary key,
  sender uuid not null references auth.users(id) on delete cascade,
  recipient uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  sent_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender <> recipient)
);
create index if not exists friend_messages_pair on public.friend_messages(sender, recipient, id desc);
create index if not exists friend_messages_unread on public.friend_messages(recipient, sender, id desc) where read_at is null;
alter table public.friend_messages enable row level security;
revoke all on public.friend_messages from public, anon, authenticated;
revoke all on sequence public.friend_messages_id_seq from public, anon, authenticated;

create or replace function public.fr_chat_list() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); result jsonb;
begin
  if me is null then raise exception 'not signed in' using errcode='42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',f.peer,'unread', (select count(*) from public.friend_messages m where m.sender=f.peer and m.recipient=me and m.read_at is null))), '[]'::jsonb)
  into result from (select case when a=me then b else a end peer from public.friends where me in (a,b) and status='yes') f;
  return result;
end $$;

create or replace function public.fr_chat_get(p_who uuid, p_before bigint default null, p_limit integer default 50) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); result jsonb; n integer := greatest(1,least(coalesce(p_limit,50),100)); oldest bigint; latest bigint; more boolean;
begin
  if me is null then raise exception 'not signed in' using errcode='42501'; end if;
  if p_who is null or not coalesce(public.are_friends(me,p_who),false) then raise exception 'fr_not' using errcode='42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'sender',x.sender,'body',x.body,'sent_at',x.sent_at) order by x.id),'[]'::jsonb), min(x.id), max(x.id)
  into result,oldest,latest from (
    select id,sender,body,sent_at from public.friend_messages where ((sender=me and recipient=p_who) or (sender=p_who and recipient=me)) and (p_before is null or id<p_before) order by id desc limit n
  ) x;
  select exists(select 1 from public.friend_messages where ((sender=me and recipient=p_who) or (sender=p_who and recipient=me)) and id<oldest) into more;
  if p_before is null and latest is not null then update public.friend_messages set read_at=now() where recipient=me and sender=p_who and id<=latest and read_at is null; end if;
  return jsonb_build_object('messages',result,'more',more);
end $$;

create or replace function public.fr_chat_send(p_who uuid,p_body text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid:=auth.uid(); msg text:=btrim(p_body); mid bigint;
begin
  if me is null then raise exception 'not signed in' using errcode='42501'; end if;
  if p_who is null or not coalesce(public.are_friends(me,p_who),false) then raise exception 'fr_not' using errcode='42501'; end if;
  if msg is null or char_length(msg) not between 1 and 500 then raise exception 'Message must be 1–500 characters' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtext('friendchat'||me::text));
  if (select count(*) from public.friend_messages where sender=me and sent_at>now()-interval '10 seconds')>=10 then raise exception 'Please wait a few seconds before sending another message' using errcode='P0001'; end if;
  insert into public.friend_messages(sender,recipient,body) values(me,p_who,msg) returning id into mid;
  return jsonb_build_object('id',mid);
end $$;

revoke all on function public.fr_chat_list(),public.fr_chat_get(uuid,bigint,integer),public.fr_chat_send(uuid,text) from public,anon,authenticated;
grant execute on function public.fr_chat_list(),public.fr_chat_get(uuid,bigint,integer),public.fr_chat_send(uuid,text) to authenticated;
notify pgrst,'reload schema';
commit;
