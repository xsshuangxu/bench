import { Platform } from 'react-native';

export type ForegroundFix = {
  lat: number;
  lon: number;
};

/**
 * One foreground fix for Here ranking. Never watch, never background, never
 * attach the point to a peer profile.
 */
export async function getForegroundFix(): Promise<ForegroundFix | null> {
  if (Platform.OS === 'web') {
    return webFix();
  }

  try {
    const Location = await import('expo-location');
    const existing = await Location.getForegroundPermissionsAsync();
    const perm =
      existing.status === 'granted'
        ? existing
        : await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return null;

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const lat = pos.coords.latitude;
    const lon = pos.coords.longitude;
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    return { lat, lon };
  } catch {
    return null;
  }
}

function webFix(): Promise<ForegroundFix | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 },
    );
  });
}
