import type { Venue } from '../types/bench';

/**
 * Keep every real distinct playground (unique id). Same street title on two OSM
 * pads is allowed — GPS distance / I’m here disambiguate, not invented numbers.
 */
export function sanitizeVenues(venues: Venue[]): Venue[] {
  const seenId = new Set<string>();
  const out: Venue[] = [];

  for (const venue of venues) {
    const id = venue.id?.trim();
    const name = venue.name?.trim();
    if (!id || !name) continue;
    if (seenId.has(id)) continue;

    const areaLabel = venue.areaLabel?.trim() ?? '';
    seenId.add(id);
    out.push({
      ...venue,
      id,
      name,
      areaLabel: areaLabel || name,
    });
  }

  return out;
}
