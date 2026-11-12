-- Standing in San Francisco: OSM tot-lots were loaded, but most have
-- area_label = 'CA' (no addr:city). Searching "San Francisco" / 「旧金山」
-- then looks empty. Nearby with location on still lists them.
-- Paste in SQL Editor. No IPA. Kill / reopen Here.

-- SF city bbox (not Oakland / Peninsula).
update public.venues
set area_label = 'San Francisco'
where is_active
  and location::geometry && ST_MakeEnvelope(-122.514, 37.708, -122.357, 37.832, 4326)
  and ST_Intersects(
    location::geometry,
    ST_SetSRID(ST_MakeEnvelope(-122.514, 37.708, -122.357, 37.832, 4326), 4326)
  )
  and area_label in ('CA', 'California', 'US-CA', '');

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
  if lower(q) in ('san francisco', 'san fran')
     or q in ('旧金山', '三藩市', '三藩') then
    q := 'san francisco';
  end if;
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

-- How many pads in the city box (expect ~150–170 if US OSM was loaded).
select count(*)::int as sf_city_pads
from public.venues
where is_active
  and ST_Intersects(
    location::geometry,
    ST_SetSRID(ST_MakeEnvelope(-122.514, 37.708, -122.357, 37.832, 4326), 4326)
  );
