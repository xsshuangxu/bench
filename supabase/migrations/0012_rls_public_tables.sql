-- Advisor CRITICAL rls_disabled_in_public (GoodTen / rofffyyytsuikpukrvmh).
-- App tables already have RLS (0001 / 0006). PostGIS still drops spatial_ref_sys
-- in public with GRANT to PUBLIC and no RLS — that is the usual email.
-- Nearby RPCs are SECURITY DEFINER; they keep reading venues.location as owner.
-- Do not re-grant venues_directory. Do not add a public SELECT policy on venues.

-- 1) Every ordinary public table must have RLS. Idempotent.
do $$
declare
  r record;
begin
  for r in
    select c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and not c.relrowsecurity
  loop
    execute format('alter table public.%I enable row level security', r.relname);
  end loop;
end $$;

-- 2) PostGIS catalog: clients never need it. Owner / SQL Editor keep access.
do $$
declare
  rel text;
begin
  foreach rel in array array[
    'spatial_ref_sys',
    'geography_columns',
    'geometry_columns',
    'raster_columns',
    'raster_overviews'
  ]
  loop
    if to_regclass('public.' || rel) is not null then
      execute format(
        'revoke all on table public.%I from public, anon, authenticated',
        rel
      );
    end if;
  end loop;
end $$;

-- 3) App tables / views: phone uses RPCs only (nearby_venues, search_venues,
--    nearby_venue_pins, report_missing_play, presence). No PostgREST dumps.
do $$
declare
  rel text;
begin
  foreach rel in array array[
    'profiles',
    'venues',
    'presence_sessions',
    'connection_requests',
    'meet_sessions',
    'coordination_messages',
    'contact_requests',
    'contacts',
    'session_feedback',
    'blocks',
    'reports',
    'feature_flags',
    'device_push_tokens',
    'missing_play_reports',
    'venues_directory',
    'missing_play_ops'
  ]
  loop
    if to_regclass('public.' || rel) is not null then
      execute format(
        'revoke all on table public.%I from public, anon, authenticated',
        rel
      );
    end if;
  end loop;
end $$;

-- Ops view: read as the caller, not the view owner.
do $$
begin
  if to_regclass('public.missing_play_ops') is not null then
    execute 'alter view public.missing_play_ops set (security_invoker = true)';
  end if;
end $$;

-- Last result is what SQL Editor shows. Expect rls_enabled = true on every row.
-- nearby_venues / search_venues / nearby_venue_pins must stay executable for anon.
select
  c.relname as table_name,
  c.relrowsecurity as rls_enabled,
  has_table_privilege('anon', format('public.%I', c.relname), 'select') as anon_select,
  has_table_privilege('anon', format('public.%I', c.relname), 'insert') as anon_insert,
  has_table_privilege('anon', format('public.%I', c.relname), 'update') as anon_update,
  has_table_privilege('anon', format('public.%I', c.relname), 'delete') as anon_delete
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
order by 1;
