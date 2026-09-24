import { Platform } from 'react-native';

/**
 * True only when this binary actually linked expo-maps (IPA 8+).
 * TestFlight 7 OTA must not import expo-maps — requireNativeModule throws.
 */
export function hasNativeAppleMaps(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    const { requireOptionalNativeModule } = require('expo-modules-core') as {
      requireOptionalNativeModule: (name: string) => unknown;
    };
    return Boolean(
      requireOptionalNativeModule('ExpoAppleMaps') || requireOptionalNativeModule('ExpoMaps'),
    );
  } catch {
    return false;
  }
}
