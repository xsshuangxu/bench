-- Nearby ranking for Here. Reads venues.location as security definer so
-- anon never needs SELECT on geography. Returns metadata + rounded meters only.
-- Coordinates are never returned. Peers never see another adult's fix.

create or replace function public.nearby_venues(
  lat double precision,
  lon double precision,
  radius_m integer default 25000
)
returns table (
  public_id text,
  name text,
  venue_type public.venue_type,
  area_label text,
  is_active boolean,
  distance_m integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    v.public_id,
    v.name,
    v.venue_type,
    v.area_label,
    v.is_active,
    round(
      ST_Distance(
        v.location,
        ST_SetSRID(ST_MakePoint(lon, lat), 4326)::geography
      )
    )::integer as distance_m
  from public.venues v
  where v.is_active = true
    and lat between -90 and 90
    and lon between -180 and 180
    and radius_m between 500 and 80000
    and ST_DWithin(
      v.location,
      ST_SetSRID(ST_MakePoint(lon, lat), 4326)::geography,
      radius_m
    )
  order by ST_Distance(
    v.location,
    ST_SetSRID(ST_MakePoint(lon, lat), 4326)::geography
  )
  limit 80;
$$;

revoke all on function public.nearby_venues(double precision, double precision, integer) from public;
grant execute on function public.nearby_venues(double precision, double precision, integer) to anon, authenticated;
