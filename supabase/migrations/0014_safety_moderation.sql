-- App Store 1.2 / safety: server block + report, hide blocked peers from Here.
-- Also return Layer-3 first name after accept; sync profile first_name.
-- Paste after 0013. SECURITY DEFINER; phones never SELECT blocks/reports.

alter table public.profiles
  add column if not exists first_name text not null default '';

-- Keep existing one-arg callers (open_here_presence → ensure_profile(handle)).
create or replace function public.ensure_profile(p_handle text default 'A')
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
  insert into public.profiles (id, display_name)
  values (uid, left(trim(p_handle), 24))
  on conflict (id) do update
    set display_name = coalesce(nullif(left(trim(p_handle), 24), ''), public.profiles.display_name),
        updated_at = timezone('utc', now());
  return uid;
end;
$$;

create or replace function public.update_my_profile(
  p_handle text,
  p_first_name text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid;
begin
  uid := public.ensure_profile(p_handle);
  update public.profiles
    set first_name = left(trim(coalesce(p_first_name, '')), 40),
        display_name = coalesce(nullif(left(trim(p_handle), 24), ''), display_name),
        updated_at = timezone('utc', now())
  where id = uid;
end;
$$;

create or replace function public.block_user(p_peer uuid)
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
  if p_peer is null or p_peer = uid then
    raise exception 'invalid peer';
  end if;

  perform public.ensure_profile('A');

  insert into public.blocks (blocker_id, blocked_id)
  values (uid, p_peer)
  on conflict (blocker_id, blocked_id) do nothing;

  update public.connection_requests
    set status = 'cancelled', responded_at = timezone('utc', now())
  where status = 'pending'
    and (
      (from_user_id = uid and to_user_id = p_peer)
      or (from_user_id = p_peer and to_user_id = uid)
    );
end;
$$;

create or replace function public.report_user(
  p_peer uuid,
  p_reason text,
  p_details text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  rid uuid;
  reason_text text;
begin
  if uid is null then
    raise exception 'not signed in';
  end if;
  if p_peer is null or p_peer = uid then
    raise exception 'invalid peer';
  end if;

  perform public.ensure_profile('A');

  reason_text := left(trim(both from coalesce(p_reason, '')), 200);
  if length(reason_text) < 1 then
    raise exception 'reason required';
  end if;

  insert into public.reports (reporter_id, reported_id, reason, details)
  values (
    uid,
    p_peer,
    reason_text,
    left(trim(both from coalesce(p_details, '')), 1000)
  )
  returning id into rid;
  return rid;
end;
$$;

-- Hide mutual blocks from the Here people list.
create or replace function public.adults_at_venue(p_public_id text)
returns table (
  peer_id uuid,
  handle text,
  willing_topics text[],
  minutes_left integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.user_id,
    nullif(p.display_handle, ''),
    p.willing_topics,
    greatest(1, ceil(extract(epoch from (p.available_until - timezone('utc', now()))) / 60.0))::integer
  from public.presence_sessions p
  join public.venues v on v.id = p.venue_id
  where v.public_id = p_public_id
    and v.is_active
    and p.ended_at is null
    and p.available_until > timezone('utc', now())
    and p.user_id <> auth.uid()
    and exists (
      select 1
      from public.presence_sessions me
      where me.user_id = auth.uid()
        and me.venue_id = p.venue_id
        and me.ended_at is null
        and me.available_until > timezone('utc', now())
    )
    and not exists (
      select 1
      from public.blocks b
      where (b.blocker_id = auth.uid() and b.blocked_id = p.user_id)
         or (b.blocker_id = p.user_id and b.blocked_id = auth.uid())
    );
$$;

-- After accept, unlock first name (Layer 3). Pending still returns handle only.
create or replace function public.my_invites()
returns table (
  id uuid,
  peer_id uuid,
  peer_handle text,
  peer_first_name text,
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
    case
      when r.status = 'pending' then ''
      else left(
        coalesce(
          nullif(pr.first_name, ''),
          nullif(pr.display_name, ''),
          'A'
        ),
        40
      )
    end,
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

revoke all on function public.update_my_profile(text, text) from public;
revoke all on function public.block_user(uuid) from public;
revoke all on function public.report_user(uuid, text, text) from public;
revoke all on function public.adults_at_venue(text) from public;
revoke all on function public.my_invites() from public;

grant execute on function public.update_my_profile(text, text) to authenticated;
grant execute on function public.block_user(uuid) to authenticated;
grant execute on function public.report_user(uuid, text, text) to authenticated;
grant execute on function public.adults_at_venue(text) to authenticated;
grant execute on function public.my_invites() to authenticated;
