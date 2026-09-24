-- Public playground coordinates to the confirming device only, so MapKit
-- can pin *listed* venues. Never a peer pin. Never a user GPS drop.
-- Does not change nearby_venues (list + east/north stay as 0005).

create or replace function public.nearby_venue_pins(
  lat double precision,
  lon double precision,
  radius_m integer default 25000
)
returns table (
  public_id text,
  lat double precision,
  lon double precision
)
language sql
stable
security definer
set search_path = public
as $$
  select
    v.public_id,
    ST_Y(v.location::geometry) as lat,
    ST_X(v.location::geometry) as lon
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

revoke all on function public.nearby_venue_pins(double precision, double precision, integer) from public;
grant execute on function public.nearby_venue_pins(double precision, double precision, integer) to anon, authenticated;
