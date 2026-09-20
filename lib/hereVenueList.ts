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
  if (opts.nearby?.length && !opts.showAll) return attachNearbyMetrics(opts.nearby, opts.nearby);
  return all;
}
