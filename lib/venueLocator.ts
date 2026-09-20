/** Nearby RPC returns rounded meters — never peer coordinates. */
export function formatDistanceM(meters: number): string {
  const m = Math.max(0, Math.round(meters));
  if (m < 1000) return `${m} m away`;
  const km = m / 1000;
  const label = km >= 10 ? km.toFixed(0) : km.toFixed(1).replace(/\.0$/, '');
  return `${label} km away`;
}
