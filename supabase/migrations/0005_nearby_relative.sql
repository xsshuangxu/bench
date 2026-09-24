-- Nearby ranking: meters + relative east/north from this phone.
-- No WGS84 of venues or peers is returned. Reconstructing a local sketch
-- still requires the device's own fix, which never leaves the phone.
-- DROP first: 0003 already created nearby_venues without east_m/north_m,
-- and CREATE OR REPLACE cannot change a function's return type.

drop function if exists public.nearby_venues(double precision, double precision, integer);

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
  distance_m integer,
  east_m integer,
  north_m integer
)
language sql
stable
security definer
set search_path = public
as $$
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
    and lat between -90 and 90
    and lon between -180 and 180
    and radius_m between 500 and 80000
    and ST_DWithin(v.location, origin.loc, radius_m)
  order by ST_Distance(v.location, origin.loc)
  limit 80;
$$;

revoke all on function public.nearby_venues(double precision, double precision, integer) from public;
grant execute on function public.nearby_venues(double precision, double precision, integer) to anon, authenticated;
