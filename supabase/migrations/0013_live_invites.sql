-- Two-device invites. Both adults must already be open Here at the same venue.
-- SECURITY DEFINER; anon/authenticated never SELECT connection_requests.
-- Screens stay; AppContext calls these names (MATCHING_RPC).

create or replace function public.send_invite(
  p_to_user uuid,
  p_public_id text,
  p_topic text,
  p_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  vid uuid;
  rid uuid;
  topic_text text;
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  if p_to_user is null or p_to_user = uid then
    raise exception 'invalid peer';
  end if;

  select id into vid
  from public.venues
  where public_id = p_public_id and is_active
  limit 1;
  if vid is null then
    raise exception 'unknown venue';
  end if;

  if not exists (
    select 1 from public.presence_sessions
    where user_id = uid and venue_id = vid
      and ended_at is null
      and available_until > timezone('utc', now())
  ) then
    raise exception 'not at venue';
  end if;

  if not exists (
    select 1 from public.presence_sessions
    where user_id = p_to_user and venue_id = vid
      and ended_at is null
      and available_until > timezone('utc', now())
  ) then
    raise exception 'peer not here';
  end if;

  if exists (
    select 1 from public.blocks
    where (blocker_id = uid and blocked_id = p_to_user)
       or (blocker_id = p_to_user and blocked_id = uid)
  ) then
    raise exception 'blocked';
  end if;

  topic_text := left(trim(both from coalesce(p_topic, '')), 200);
  if length(topic_text) < 1 then
    raise exception 'topic required';
  end if;

  select id into rid
  from public.connection_requests
  where from_user_id = uid
    and to_user_id = p_to_user
    and venue_id = vid
    and status = 'pending'
    and expires_at > timezone('utc', now())
  limit 1;
  if rid is not null then
    return rid;
  end if;

  insert into public.connection_requests (
    venue_id, from_user_id, to_user_id, topic, note, status, expires_at
  ) values (
    vid, uid, p_to_user, topic_text, left(coalesce(p_note, ''), 1000),
    'pending', timezone('utc', now()) + interval '20 minutes'
  )
  returning id into rid;
  return rid;
end;
$$;

create or replace function public.accept_invite(p_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  update public.connection_requests
    set status = 'accepted', responded_at = timezone('utc', now())
  where id = p_id
    and to_user_id = uid
    and status = 'pending'
    and expires_at > timezone('utc', now());
  if not found then
    raise exception 'invite not found';
  end if;
  return p_id;
end;
$$;

create or replace function public.decline_invite(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  update public.connection_requests
    set status = 'declined', responded_at = timezone('utc', now())
  where id = p_id
    and to_user_id = uid
    and status = 'pending';
end;
$$;

create or replace function public.start_meet(p_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  vid uuid;
  mid uuid;
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  select venue_id into vid
  from public.connection_requests
  where id = p_id
    and status = 'accepted'
    and (from_user_id = uid or to_user_id = uid);
  if vid is null then
    raise exception 'invite not accepted';
  end if;

  select id into mid
  from public.meet_sessions
  where connection_request_id = p_id
    and ended_at is null
  limit 1;
  if mid is not null then
    return mid;
  end if;

  insert into public.meet_sessions (connection_request_id, venue_id)
  values (p_id, vid)
  returning id into mid;
  return mid;
end;
$$;

create or replace function public.my_invites()
returns table (
  id uuid,
  peer_id uuid,
  peer_handle text,
  venue_public_id text,
  venue_name text,
  topic text,
  note text,
  status text,
  inbound boolean,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.id,
    case when r.from_user_id = auth.uid() then r.to_user_id else r.from_user_id end,
    left(coalesce(nullif(pr.display_name, ''), 'A'), 8),
    v.public_id,
    v.name,
    r.topic,
    r.note,
    r.status::text,
    (r.to_user_id = auth.uid()),
    r.created_at
  from public.connection_requests r
  join public.venues v on v.id = r.venue_id
  join public.profiles pr
    on pr.id = case when r.from_user_id = auth.uid() then r.to_user_id else r.from_user_id end
  where auth.uid() is not null
    and (r.from_user_id = auth.uid() or r.to_user_id = auth.uid())
    and r.created_at > timezone('utc', now()) - interval '24 hours'
  order by r.created_at desc
  limit 40;
$$;

create or replace function public.request_keep_in_touch(p_meet_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  other uuid;
  a uuid;
  b uuid;
begin
  if uid is null then
    raise exception 'not signed in';
  end if;

  select case
    when cr.from_user_id = uid then cr.to_user_id
    else cr.from_user_id
  end into other
  from public.meet_sessions ms
  join public.connection_requests cr on cr.id = ms.connection_request_id
  where ms.id = p_meet_id
    and (cr.from_user_id = uid or cr.to_user_id = uid);
  if other is null then
    raise exception 'meet not found';
  end if;

  insert into public.contact_requests (meet_session_id, from_user_id, to_user_id)
  values (p_meet_id, uid, other)
  on conflict (meet_session_id, from_user_id) do nothing;

  if exists (
    select 1 from public.contact_requests
    where meet_session_id = p_meet_id and from_user_id = other
  ) then
    if uid < other then a := uid; b := other; else a := other; b := uid; end if;
    insert into public.contacts (user_a, user_b)
    values (a, b)
    on conflict (user_a, user_b) do nothing;
    return true;
  end if;
  return false;
end;
$$;

create or replace function public.my_contacts()
returns table (
  peer_id uuid,
  peer_name text,
  venue_name text,
  topic text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    case when c.user_a = auth.uid() then c.user_b else c.user_a end,
    left(coalesce(nullif(pr.display_name, ''), 'A'), 8),
    coalesce(v.name, ''),
    coalesce(cr.topic, ''),
    c.created_at
  from public.contacts c
  join public.profiles pr
    on pr.id = case when c.user_a = auth.uid() then c.user_b else c.user_a end
  left join lateral (
    select r.topic, r.venue_id
    from public.connection_requests r
    where (r.from_user_id = c.user_a and r.to_user_id = c.user_b)
       or (r.from_user_id = c.user_b and r.to_user_id = c.user_a)
    order by r.created_at desc
    limit 1
  ) cr on true
  left join public.venues v on v.id = cr.venue_id
  where auth.uid() is not null
    and (c.user_a = auth.uid() or c.user_b = auth.uid())
  order by c.created_at desc
  limit 40;
$$;

revoke all on function public.send_invite(uuid, text, text, text) from public;
revoke all on function public.accept_invite(uuid) from public;
revoke all on function public.decline_invite(uuid) from public;
revoke all on function public.start_meet(uuid) from public;
revoke all on function public.my_invites() from public;
revoke all on function public.request_keep_in_touch(uuid) from public;
revoke all on function public.my_contacts() from public;

grant execute on function public.send_invite(uuid, text, text, text) to authenticated;
grant execute on function public.accept_invite(uuid) to authenticated;
grant execute on function public.decline_invite(uuid) to authenticated;
grant execute on function public.start_meet(uuid) to authenticated;
grant execute on function public.my_invites() to authenticated;
grant execute on function public.request_keep_in_touch(uuid) to authenticated;
grant execute on function public.my_contacts() to authenticated;
