-- Missing tot-lot reports. Coordinates stay server-only — never a venue
-- until a human verifies. Anon may insert via RPC, never SELECT location.

create table if not exists public.missing_play_reports (
  id uuid primary key default gen_random_uuid(),
  location geography(point, 4326) not null,
  note text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.missing_play_reports enable row level security;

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
  insert into public.missing_play_reports (location, note)
  values (
    ST_SetSRID(ST_MakePoint(lon, lat), 4326)::geography,
    left(coalesce(note, ''), 200)
  );
end;
$$;

revoke all on function public.report_missing_play(double precision, double precision, text) from public;
grant execute on function public.report_missing_play(double precision, double precision, text) to anon, authenticated;
revoke all on table public.missing_play_reports from anon, authenticated;
