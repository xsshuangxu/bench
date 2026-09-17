-- Public venue directory: clients may read metadata only (no geography).
-- Nearby/check-in RPCs (service role / security definer) come later.

create or replace view public.venues_directory
with (security_invoker = true)
as
select
  public_id,
  name,
  venue_type,
  area_label,
  is_active,
  created_at
from public.venues
where is_active = true;

grant select on public.venues_directory to anon, authenticated;

-- Allow anon/authenticated to read active venue rows for the view (invoker).
-- App queries must omit `location` (see lib/venues.ts). Never select * from venues in clients.
create policy "venues_select_active_metadata"
  on public.venues
  for select
  to anon, authenticated
  using (is_active = true);
