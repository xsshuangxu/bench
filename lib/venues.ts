import { adultsAtVenue, MOCK_VENUES } from '@/lib/mockData';
import { sanitizeVenues } from '@/lib/sanitizeVenues';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import type { Venue, VenueType } from '@/types/bench';

type DirectoryRow = {
  public_id: string;
  name: string;
  venue_type: VenueType;
  area_label: string;
  is_active: boolean;
};

function rankName(name: string): number {
  if (/^(Eastvale|Ontario|Norco) Playground/.test(name)) return 2;
  return 1;
}

function mapRow(
  row: DirectoryRow,
  extras?: { distanceM?: number; eastM?: number; northM?: number },
): Venue {
  const peers = adultsAtVenue(row.public_id).length;
  const venue: Venue = {
    id: row.public_id,
    name: row.name,
    areaLabel: row.area_label,
    venueType: row.venue_type,
    openUntil: '18:00',
    adultsPresent: peers,
  };
  if (typeof extras?.distanceM === 'number' && Number.isFinite(extras.distanceM)) {
    venue.distanceM = Math.max(0, Math.round(extras.distanceM));
  }
  if (typeof extras?.eastM === 'number' && Number.isFinite(extras.eastM)) {
    venue.eastM = Math.round(extras.eastM);
  }
  if (typeof extras?.northM === 'number' && Number.isFinite(extras.northM)) {
    venue.northM = Math.round(extras.northM);
  }
  return venue;
}

export type VenueLoadResult = {
  venues: Venue[];
  source: 'supabase' | 'local_seed';
};

type NearbyRow = DirectoryRow & {
  distance_m?: number;
  east_m?: number;
  north_m?: number;
};

/**
 * Rank playgrounds near a one-shot foreground fix. RPC is security definer so
 * `venues.location` never ships to the client or to peers. A later satellite
 * picker may send nearby *public playground* points to this device only.
 */
export async function loadNearbyVenues(
  lat: number,
  lon: number,
  radiusM = 25000,
): Promise<Venue[]> {
  const supabase = getSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc('nearby_venues', {
    lat,
    lon,
    radius_m: radiusM,
  });

  if (error || !data?.length) return [];

  return sanitizeVenues(
    (data as NearbyRow[]).map((row) =>
      mapRow(row, {
        distanceM: row.distance_m,
        eastM: row.east_m,
        northM: row.north_m,
      }),
    ),
  );
}

/**
 * Load venues at runtime. Prefer Supabase so inventory can change without App Store rebuilds.
 * Falls back to bundled IE-West OSM seed when env is missing or the request fails.
 */
export async function loadVenues(): Promise<VenueLoadResult> {
  if (!isSupabaseConfigured()) {
    return { venues: sanitizeVenues(MOCK_VENUES), source: 'local_seed' };
  }

  const supabase = getSupabase();
  if (!supabase) {
    return { venues: sanitizeVenues(MOCK_VENUES), source: 'local_seed' };
  }

  // Never select `location` — coordinates stay server-side for nearby RPCs.
  const { data, error } = await supabase
    .from('venues_directory')
    .select('public_id, name, venue_type, area_label, is_active')
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error || !data?.length) {
    return { venues: sanitizeVenues(MOCK_VENUES), source: 'local_seed' };
  }

  const venues = sanitizeVenues(
    (data as DirectoryRow[])
      .map((row) => mapRow(row))
      .sort((a, b) => {
        const r = rankName(a.name) - rankName(b.name);
        if (r !== 0) return r;
        return a.name.localeCompare(b.name);
      }),
  );

  return { venues, source: 'supabase' };
}

/** Server-only ops flag. Does not create or publish a venue. */
export async function reportMissingPlay(
  lat: number,
  lon: number,
  note = '',
): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  const { error } = await supabase.rpc('report_missing_play', {
    lat,
    lon,
    note: note.slice(0, 200),
  });
  return !error;
}
