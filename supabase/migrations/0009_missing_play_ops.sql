-- Ops-only review queue. Never grant this to anon / the app.
-- Users insert via report_missing_play; humans decide whether to seed a venue.

alter table public.missing_play_reports
  add column if not exists status text not null default 'pending';

create or replace view public.missing_play_ops as
select
  r.id,
  r.created_at,
  r.status,
  r.note,
  ST_Y(r.location::geometry) as lat,
  ST_X(r.location::geometry) as lon,
  concat(
    'https://maps.apple.com/?ll=',
    ST_Y(r.location::geometry)::text,
    ',',
    ST_X(r.location::geometry)::text,
    '&z=18'
  ) as apple_maps
from public.missing_play_reports r;

revoke all on table public.missing_play_ops from anon, authenticated;
revoke all on table public.missing_play_reports from anon, authenticated;
