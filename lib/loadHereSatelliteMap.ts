import type { ComponentType } from 'react';

import type { Venue } from '@/types/bench';

export type HereSatelliteMapProps = {
  pins: Venue[];
  userLat: number;
  userLon: number;
  onConfirm: (venueId: string) => void;
};

/**
 * Lazy-load MapKit only after the native module is present.
 * A static import of expo-maps crashes TestFlight 7 (no ExpoAppleMaps).
 */
export function loadHereSatelliteMap(): ComponentType<HereSatelliteMapProps> | null {
  try {
    return require('@/components/ui/HereSatelliteMap').HereSatelliteMap;
  } catch {
    return null;
  }
}
