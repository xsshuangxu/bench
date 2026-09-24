import type { Venue } from '../types/bench';
import { VENUE_TYPE_LABEL } from '../types/bench';

export function searchVenues(venues: Venue[], query: string): Venue[] {
  const q = query.trim().toLowerCase();
  if (!q) return venues;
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
 * Location-off (`nearby === null`) must not harvest GPS. Search / browse-all
 * must not look like “drop a pin.” Standing anywhere never creates a venue.
 */
export function shouldOfferMissingPlayReport(opts: {
  nearby: Venue[] | null;
  query: string;
  showAll: boolean;
}): boolean {
  if (opts.nearby === null) return false;
  if (opts.query.trim() || opts.showAll) return false;
  return isCoverageGap(opts.nearby);
}

/** Nearby-first when the box is empty; search always runs on the full pool. */
export function listVenuesForHere(opts: {
  all: Venue[];
  nearby: Venue[] | null;
  query: string;
  showAll: boolean;
}): Venue[] {
  const all = attachNearbyMetrics(opts.all, opts.nearby);
  const q = opts.query.trim();
  if (q) return searchVenues(all, q);
  if (opts.nearby === null) return all;
  if (!opts.showAll && isCoverageGap(opts.nearby)) {
    return attachNearbyMetrics(opts.nearby, opts.nearby).slice(0, 3);
  }
  if (opts.nearby.length && !opts.showAll) return attachNearbyMetrics(opts.nearby, opts.nearby);
  return all;
}
