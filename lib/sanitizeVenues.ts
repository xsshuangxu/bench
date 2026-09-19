import type { Venue } from '../types/bench';

function norm(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Keep every real distinct playground. Drop empty rows and exact name+area dupes
 * so Here can render a continuous card list.
 */
export function sanitizeVenues(venues: Venue[]): Venue[] {
  const seenId = new Set<string>();
  const seenLabel = new Set<string>();
  const out: Venue[] = [];

  for (const venue of venues) {
    const id = venue.id?.trim();
    const name = venue.name?.trim();
    if (!id || !name) continue;
    if (seenId.has(id)) continue;

    const areaLabel = venue.areaLabel?.trim() ?? '';
    const labelKey = `${norm(name)}|${norm(areaLabel)}`;
    if (seenLabel.has(labelKey)) continue;

    seenId.add(id);
    seenLabel.add(labelKey);
    out.push({
      ...venue,
      id,
      name,
      areaLabel: areaLabel || name,
    });
  }

  return out;
}
