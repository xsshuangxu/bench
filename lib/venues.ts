import { MOCK_VENUES } from '@/lib/mockData';
import { sanitizeVenues } from '@/lib/sanitizeVenues';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import { keepLocalPool, NEARBY_RADIUS_M, SEARCH_RESULT_LIMIT } from '@/lib/venuePool';
import type { Venue, VenueType } from '@/types/bench';

type DirectoryRow = {
  public_id: string;
  name: string;
  venue_type: VenueType;
  area_label: string;
  is_active: boolean;
};

function mapRow(
  row: DirectoryRow,
  extras?: { distanceM?: number; eastM?: number; northM?: number; lat?: number; lon?: number },
): Venue {
  const venue: Venue = {
    id: row.public_id,
    name: row.name,
    areaLabel: row.area_label,
    venueType: row.venue_type,
    openUntil: '18:00',
    adultsPresent: 0,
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
  if (typeof extras?.lat === 'number' && Number.isFinite(extras.lat)) {
    venue.lat = extras.lat;
  }
  if (typeof extras?.lon === 'number' && Number.isFinite(extras.lon)) {
    venue.lon = extras.lon;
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

type PinRow = { public_id: string; lat?: number; lon?: number };

/**
 * Public playground WGS84 for this device’s satellite picker.
 * Peers never receive these points. User GPS is never inserted as a pin.
 */
export async function loadNearbyVenuePins(
  lat: number,
  lon: number,
  radiusM = NEARBY_RADIUS_M,
): Promise<Map<string, { lat: number; lon: number }>> {
  const out = new Map<string, { lat: number; lon: number }>();
  const supabase = getSupabase();
  if (!supabase) return out;

  const { data, error } = await supabase.rpc('nearby_venue_pins', {
    lat,
    lon,
    radius_m: radiusM,
  });
  if (error || !data?.length) return out;

  for (const row of data as PinRow[]) {
    const id = row.public_id?.trim();
    if (!id) continue;
    if (typeof row.lat !== 'number' || !Number.isFinite(row.lat)) continue;
    if (typeof row.lon !== 'number' || !Number.isFinite(row.lon)) continue;
    if (row.lat < -90 || row.lat > 90 || row.lon < -180 || row.lon > 180) continue;
    out.set(id, { lat: row.lat, lon: row.lon });
  }
  return out;
}

export function mergeVenuePins(
  venues: Venue[],
  pins: Map<string, { lat: number; lon: number }>,
): Venue[] {
  if (!pins.size) return venues;
  return venues.map((venue) => {
    const hit = pins.get(venue.id);
    if (!hit) return venue;
    return { ...venue, lat: hit.lat, lon: hit.lon };
  });
}

/**
 * Rank playgrounds near a one-shot foreground fix. RPC is security definer so
 * `venues.location` is not selected by the directory. Satellite pins use a
 * separate RPC — public playground points to this device only, never to peers.
 */
export async function loadNearbyVenues(
  lat: number,
  lon: number,
  radiusM = NEARBY_RADIUS_M,
): Promise<Venue[]> {
  const supabase = getSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc('nearby_venues', {
    lat,
    lon,
    radius_m: radiusM,
  });

  if (error || !data?.length) return [];

  return keepLocalPool(
    sanitizeVenues(
      (data as NearbyRow[]).map((row) =>
        mapRow(row, {
          distanceM: row.distance_m,
          eastM: row.east_m,
          northM: row.north_m,
        }),
      ),
    ),
    radiusM,
  );
}

/** Client search: 2–80 chars, no LIKE wildcards. Server repeats the same gates. */
export function sanitizeSearchQuery(raw: string): string {
  const q = raw.trim().replace(/[%_]/g, '').slice(0, 80);
  const lower = q.toLowerCase();
  if (lower === 'san francisco' || lower === 'san fran' || q === '旧金山' || q === '三藩市' || q === '三藩') {
    return 'san francisco';
  }
  return q;
}

/**
 * Name search inside the same nearby radius as the list. NYC cannot match Texas.
 * Requires a phone fix. Does not select `venues_directory`.
 */
export async function searchNearbyVenues(
  lat: number,
  lon: number,
  query: string,
  radiusM = NEARBY_RADIUS_M,
): Promise<Venue[]> {
  const q = sanitizeSearchQuery(query);
  if (q.length < 2) return [];

  const supabase = getSupabase();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc('search_venues', {
    lat,
    lon,
    query_text: q,
    radius_m: radiusM,
    result_limit: SEARCH_RESULT_LIMIT,
  });
  if (error || !data?.length) return [];

  return keepLocalPool(
    sanitizeVenues(
      (data as NearbyRow[]).map((row) =>
        mapRow(row, {
          distanceM: row.distance_m,
          eastM: row.east_m,
          northM: row.north_m,
        }),
      ),
    ),
    radiusM,
  );
}

/**
 * Runtime inventory is nearby / search RPCs only.
 * Never download `venues_directory` — a Texas phone must not see New York.
 * Local seed is the offline / no-env fallback, not a national dump.
 */
export async function loadVenues(): Promise<VenueLoadResult> {
  if (!isSupabaseConfigured()) {
    return { venues: sanitizeVenues(MOCK_VENUES), source: 'local_seed' };
  }
  return { venues: [], source: 'supabase' };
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
