-- Nearby-only search. NYC must not download Texas.
-- Clients never select venues_directory. Inventory is RPC + radius + limit.

create or replace function public.search_venues(
  lat double precision,
  lon double precision,
  query_text text,
  radius_m integer default 25000,
  result_limit integer default 20
)
returns table (
  public_id text,
  name text,
  venue_type public.venue_type,
  area_label text,
  is_active boolean,
  distance_m integer,
  east_m integer,
  north_m integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  q text;
  lim integer;
begin
  q := left(trim(both from coalesce(query_text, '')), 80);
  q := replace(replace(q, '%', ''), '_', '');
  if length(q) < 2 then
    return;
  end if;

  if lat is null or lon is null then
    return;
  end if;
  if lat < -90 or lat > 90 or lon < -180 or lon > 180 then
    return;
  end if;
  if radius_m is null or radius_m < 500 or radius_m > 80000 then
    return;
  end if;

  lim := least(greatest(coalesce(result_limit, 20), 1), 40);

  return query
  with origin as (
    select ST_SetSRID(ST_MakePoint(lon, lat), 4326)::geography as loc
  )
  select
    v.public_id,
    v.name,
    v.venue_type,
    v.area_label,
    v.is_active,
    round(ST_Distance(v.location, origin.loc))::integer as distance_m,
    coalesce(
      round(
        ST_Distance(v.location, origin.loc) * sin(ST_Azimuth(origin.loc, v.location))
      )::integer,
      0
    ) as east_m,
    coalesce(
      round(
        ST_Distance(v.location, origin.loc) * cos(ST_Azimuth(origin.loc, v.location))
      )::integer,
      0
    ) as north_m
  from public.venues v, origin
  where v.is_active = true
    and ST_DWithin(v.location, origin.loc, radius_m)
    and (
      position(lower(q) in lower(v.name)) > 0
      or position(lower(q) in lower(v.area_label)) > 0
    )
  order by ST_Distance(v.location, origin.loc)
  limit lim;
end;
$$;

revoke all on function public.search_venues(double precision, double precision, text, integer, integer) from public;
grant execute on function public.search_venues(double precision, double precision, text, integer, integer) to anon, authenticated;

-- Anon must not dump the national directory. Ops still use SQL Editor / service role.
revoke select on public.venues_directory from anon, authenticated;
drop policy if exists "venues_select_active_metadata" on public.venues;

-- After this file succeeds, run these as their own statements (last result is what you see):
--   select has_table_privilege('anon', 'public.venues_directory', 'select') as anon_can_dump_directory;
--   Expected: false
--   select proname from pg_proc where proname in ('search_venues', 'nearby_venues') order by 1;
--   Expected: nearby_venues, search_venues
