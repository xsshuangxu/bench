/** One phone, one circle. NYC and Texas never share a list. */
export const NEARBY_RADIUS_M = 25_000;
export const SEARCH_RESULT_LIMIT = 20;

/**
 * Drop any row outside the nearby circle.
 * Defense in depth if a future RPC grows; matching is still venue_id.
 */
export function keepLocalPool<T extends { distanceM?: number }>(
  venues: T[],
  maxM = NEARBY_RADIUS_M,
): T[] {
  return venues.filter((venue) => {
    if (typeof venue.distanceM !== 'number' || !Number.isFinite(venue.distanceM)) return false;
    return venue.distanceM <= maxM;
  });
}
