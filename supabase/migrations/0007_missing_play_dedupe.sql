-- Missing-play reports stay an ops queue. Repeat GPS drops on the same
-- block must not become a backdoor venue list. Never auto-creates a venue.

create index if not exists missing_play_reports_location_gix
  on public.missing_play_reports using gist (location);

create or replace function public.report_missing_play(
  lat double precision,
  lon double precision,
  note text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if lat < -90 or lat > 90 or lon < -180 or lon > 180 then
    raise exception 'invalid coordinates';
  end if;

  -- Collapse “I dropped here again” on the same ~block within a day.
  if exists (
    select 1
    from public.missing_play_reports
    where created_at > timezone('utc', now()) - interval '24 hours'
      and ST_DWithin(
        location,
        ST_SetSRID(ST_MakePoint(lon, lat), 4326)::geography,
        80
      )
  ) then
    return;
  end if;

  insert into public.missing_play_reports (location, note)
  values (
    ST_SetSRID(ST_MakePoint(lon, lat), 4326)::geography,
    left(coalesce(note, ''), 200)
  );
end;
$$;
