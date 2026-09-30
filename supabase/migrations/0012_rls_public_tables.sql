-- Advisor CRITICAL rls_disabled_in_public on GoodTen.
-- App tables already have RLS (0001 / 0006). The mail is almost always
-- PostGIS public.spatial_ref_sys: owned by supabase_admin, SQL Editor
-- cannot ALTER it (42501 must be owner). That table is EPSG codes, not
-- user data — a known false positive. Do not move the PostGIS extension.
-- Nearby RPCs stay SECURITY DEFINER. Do not re-grant venues_directory.

-- 1) RLS only on public tables this role owns. Skip PostGIS catalog.
do $$
declare
  r record;
begin
  for r in
    select c.relname, c.relowner
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and not c.relrowsecurity
      and c.relname not in (
        'spatial_ref_sys',
        'geometry_columns',
        'geography_columns',
        'raster_columns',
        'raster_overviews'
      )
  loop
    begin
      if pg_has_role(current_user, r.relowner, 'MEMBER') then
        execute format('alter table public.%I enable row level security', r.relname);
      end if;
    exception when insufficient_privilege then
      raise notice 'skip rls on %', r.relname;
    end;
  end loop;
end $$;

-- 2) Best-effort: stop API roles hitting the PostGIS catalog.
-- ALTER RLS is impossible; REVOKE often still works. Ignore if not owner.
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
    if to_regclass('public.' || rel) is null then
      continue;
    end if;
    begin
      execute format(
        'revoke all on table public.%I from anon, authenticated',
        rel
      );
    exception when insufficient_privilege then
      raise notice 'skip revoke on %', rel;
    end;
  end loop;
end $$;

-- 3) App tables / views: phone uses RPCs only. No PostgREST dumps.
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
    if to_regclass('public.' || rel) is null then
      continue;
    end if;
    begin
      execute format(
        'revoke all on table public.%I from public, anon, authenticated',
        rel
      );
    exception when insufficient_privilege then
      raise notice 'skip revoke on %', rel;
    end;
  end loop;
end $$;

do $$
begin
  if to_regclass('public.missing_play_ops') is not null then
    execute 'alter view public.missing_play_ops set (security_invoker = true)';
  end if;
end $$;

-- Last result is what SQL Editor shows.
-- App tables: rls_enabled = true, anon_* = false.
-- spatial_ref_sys: rls_enabled stays false (PostGIS / supabase_admin). Ignore that mail.
select
  c.relname as table_name,
  pg_get_userbyid(c.relowner) as owner,
  c.relrowsecurity as rls_enabled,
  (c.relname in (
    'spatial_ref_sys',
    'geometry_columns',
    'geography_columns',
    'raster_columns',
    'raster_overviews'
  )) as postgis_catalog,
  has_table_privilege('anon', format('public.%I', c.relname), 'select') as anon_select,
  has_table_privilege('anon', format('public.%I', c.relname), 'insert') as anon_insert,
  has_table_privilege('anon', format('public.%I', c.relname), 'update') as anon_update,
  has_table_privilege('anon', format('public.%I', c.relname), 'delete') as anon_delete
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
order by 1;
