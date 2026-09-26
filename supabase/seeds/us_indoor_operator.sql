-- Named indoor play / trampoline that OSM missed. Operator SQL — not user GPS.
-- Upsert by public_id. Safe to re-run. No cafés.
-- Big Air Corona: 705 N Main St (same plaza as Aldi / Chuze). OSM has the plaza, not the park.
begin;

insert into public.venues (public_id, name, venue_type, area_label, location, checkin_radius_m) values
  ('chain-bigair-corona', 'Big Air Trampoline Park', 'trampoline_park', 'Corona · North Main Street', ST_SetSRID(ST_MakePoint(-117.56262, 33.89029), 4326)::geography, 200),
  ('chain-skyzone-rc', 'Sky Zone Trampoline Park', 'trampoline_park', 'Rancho Cucamonga · Foothill Boulevard', ST_SetSRID(ST_MakePoint(-117.5931084, 34.1063989), 4326)::geography, 200),
  ('chain-kidsempire-ontario', 'Kids Empire Ontario', 'indoor_play_center', 'Ontario · West G Street', ST_SetSRID(ST_MakePoint(-117.6525468, 34.0711709), 4326)::geography, 200),
  ('chain-lolkids-ontario', 'LOL Kids Club Ontario', 'indoor_play_center', 'Ontario · Milliken Avenue', ST_SetSRID(ST_MakePoint(-117.5580818, 34.0570104), 4326)::geography, 200),
  ('chain-getair-corona', 'Get Air Corona', 'trampoline_park', 'Corona · Cabot Drive', ST_SetSRID(ST_MakePoint(-117.5042311, 33.8143371), 4326)::geography, 200),
  ('chain-iplayology-corona', 'iPlayology Corona', 'indoor_play_center', 'Corona · Cabot Drive', ST_SetSRID(ST_MakePoint(-117.5043639, 33.8140648), 4326)::geography, 200)
on conflict (public_id) do update set
  name = excluded.name,
  venue_type = excluded.venue_type,
  area_label = excluded.area_label,
  location = excluded.location,
  checkin_radius_m = excluded.checkin_radius_m,
  is_active = true;

commit;
