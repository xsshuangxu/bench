-- Live presence at a confirmed venue. Additive. No peer coordinates.
-- Caller must have (or just created) an active session at the same venue to see others.

alter table public.presence_sessions
  add column if not exists willing_topics text[] not null default '{}';

alter table public.presence_sessions
  add column if not exists display_handle text not null default '';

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

create or replace function public.open_here_presence(
  p_public_id text,
  p_minutes integer,
  p_topics text[] default '{}',
  p_handle text default 'A'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid;
  vid uuid;
  until_ts timestamptz;
begin
  uid := public.ensure_profile(p_handle);
  select id into vid from public.venues where public_id = p_public_id and is_active;
  if vid is null then
    raise exception 'unknown venue';
  end if;
  if p_minutes < 10 or p_minutes > 180 then
    raise exception 'invalid duration';
  end if;
  until_ts := timezone('utc', now()) + make_interval(mins => p_minutes);

  insert into public.presence_sessions (
    user_id, venue_id, available_until, willing_topics, display_handle, ended_at
  ) values (
    uid, vid, until_ts, coalesce(p_topics, '{}'), left(trim(coalesce(p_handle, 'A')), 8), null
  )
  on conflict (user_id) do update set
    venue_id = excluded.venue_id,
    available_until = excluded.available_until,
    willing_topics = excluded.willing_topics,
    display_handle = excluded.display_handle,
    ended_at = null;
  return uid;
end;
$$;

create or replace function public.close_here_presence()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  update public.presence_sessions
    set ended_at = timezone('utc', now())
    where user_id = auth.uid() and ended_at is null;
end;
$$;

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
    );
$$;

revoke all on function public.ensure_profile(text) from public;
revoke all on function public.open_here_presence(text, integer, text[], text) from public;
revoke all on function public.close_here_presence() from public;
revoke all on function public.adults_at_venue(text) from public;

grant execute on function public.ensure_profile(text) to authenticated;
grant execute on function public.open_here_presence(text, integer, text[], text) to authenticated;
grant execute on function public.close_here_presence() to authenticated;
grant execute on function public.adults_at_venue(text) to authenticated;
