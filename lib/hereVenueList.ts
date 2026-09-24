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

/** Nearby-first when the box is empty; search always runs on the full pool. */
export function listVenuesForHere(opts: {
  all: Venue[];
  nearby: Venue[] | null;
  query: string;
  showAll: boolean;
}): Venue[] {
  const q = opts.query.trim();
  if (q) return searchVenues(opts.all, q);
  if (opts.nearby?.length && !opts.showAll) return opts.nearby;
  return opts.all;
}
