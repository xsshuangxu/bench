import type { Venue } from '../types/bench';
import { VENUE_TYPE_LABEL } from '../types/bench';

export function searchVenues(venues: Venue[], query: string): Venue[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  return venues.filter((v) => {
    const typeLabel = VENUE_TYPE_LABEL[v.venueType] ?? '';
    const hay = `${v.name} ${v.areaLabel} ${typeLabel}`.toLowerCase();
    return hay.includes(q);
  });
}

/** Copy GPS meters / local offsets onto directory rows (search included). */
export function attachNearbyMetrics(venues: Venue[], nearby: Venue[] | null): Venue[] {
  if (!nearby?.length) return venues;
  const byId = new Map(nearby.map((row) => [row.id, row]));
  return venues.map((venue) => {
    const hit = byId.get(venue.id);
    if (!hit) return venue;
    return {
      ...venue,
      distanceM: hit.distanceM,
      eastM: hit.eastM,
      northM: hit.northM,
      lat: hit.lat,
      lon: hit.lon,
    };
  });
}

/** Closer than this is "maybe this pad". Farther = listed inventory is somewhere else. */
export const ON_PAD_M = 400;

export function isCoverageGap(nearby: Venue[] | null): boolean {
  if (nearby === null) return false;
  if (!nearby.length) return true;
  const nearest = nearby[0]?.distanceM;
  return typeof nearest === 'number' && nearest > ON_PAD_M;
}

/**
 * Flag-for-review is only for a real coverage gap with a phone fix.
 * Location-off (`nearby === null`) must not harvest GPS. Search must not look
 * like “drop a pin.” Standing anywhere never creates a venue.
 */
export function shouldOfferMissingPlayReport(opts: {
  nearby: Venue[] | null;
  query: string;
}): boolean {
  if (opts.nearby === null) return false;
  if (opts.query.trim().length >= 2) return false;
  return isCoverageGap(opts.nearby);
}

/** Satellite pins: walkable listed pads only. User GPS is never a pin. */
export const SATELLITE_PIN_M = 1200;

export function pinsForSatellite(venues: Venue[], maxM = SATELLITE_PIN_M): Venue[] {
  return venues.filter((venue) => {
    if (typeof venue.lat !== 'number' || !Number.isFinite(venue.lat)) return false;
    if (typeof venue.lon !== 'number' || !Number.isFinite(venue.lon)) return false;
    if (typeof venue.distanceM !== 'number' || !Number.isFinite(venue.distanceM)) return false;
    if (venue.distanceM > maxM) return false;
    return venue.lat >= -90 && venue.lat <= 90 && venue.lon >= -180 && venue.lon <= 180;
  });
}

/**
 * Hybrid map is recognition for listed pads within SATELLITE_PIN_M.
 * Still shown when the nearest pad is farther than ON_PAD_M — the empty card
 * stays honest; the map does not become a pin-drop.
 */
export function shouldShowSatelliteMap(opts: {
  enabled: boolean;
  native: boolean;
  pins: Venue[];
}): boolean {
  return opts.enabled && opts.native && opts.pins.length > 0;
}

/**
 * Nearby-only pool. Search uses geo-scoped hits (RPC or local seed).
 * Never dump a nationwide / market-wide directory.
 */
/** Fetch nearby even after an OTA reload if I’m here was saved but venues are not in memory. */
export function shouldLoadHereNearby(opts: {
  hereOpen: boolean;
  activeVenueId: string | null;
  venueIds: string[];
}): boolean {
  if (!opts.hereOpen) return true;
  if (!opts.activeVenueId) return true;
  return !opts.venueIds.includes(opts.activeVenueId);
}

export function listVenuesForHere(opts: {
  nearby: Venue[] | null;
  searchHits: Venue[] | null;
  query: string;
}): Venue[] {
  const q = opts.query.trim();
  if (q.length >= 2) {
    const hits = opts.searchHits ?? [];
    return attachNearbyMetrics(hits, opts.nearby);
  }
  if (opts.nearby === null) return [];
  if (isCoverageGap(opts.nearby)) {
    return attachNearbyMetrics(opts.nearby, opts.nearby).slice(0, 3);
  }
  return attachNearbyMetrics(opts.nearby, opts.nearby);
}
