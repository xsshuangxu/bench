import { AppleMaps } from 'expo-maps';
import { StyleSheet, Text, View } from 'react-native';

import { fonts, palette, spacing } from '@/constants/Theme';
import type { HereSatelliteMapProps } from '@/lib/loadHereSatelliteMap';

/**
 * Listed playgrounds only. Tap a pin = I’m here.
 * Map taps / long-press do not create a venue.
 */
export function HereSatelliteMap({ pins, userLat, userLon, onConfirm }: HereSatelliteMapProps) {
  const listedIds = new Set(pins.map((p) => p.id));
  const markers = pins.map((venue) => ({
    id: venue.id,
    title: venue.name,
    coordinates: { latitude: venue.lat as number, longitude: venue.lon as number },
    tintColor: palette.leaf,
    systemImage: 'mappin.circle.fill',
  }));

  return (
    <View style={styles.wrap}>
      <AppleMaps.View
        style={styles.map}
        cameraPosition={{
          coordinates: { latitude: userLat, longitude: userLon },
          zoom: 16,
        }}
        markers={markers}
        properties={{
          mapType: AppleMaps.MapType.HYBRID,
          isMyLocationEnabled: true,
          selectionEnabled: false,
          pointsOfInterest: { including: [] },
        }}
        uiSettings={{
          myLocationButtonEnabled: false,
          compassEnabled: true,
        }}
        onMarkerClick={(marker) => {
          const id = marker.id;
          if (id && listedIds.has(id)) onConfirm(id);
        }}
        onMapClick={() => {
          /* Recognition only. Never drop a pin / save GPS as a venue. */
        }}
      />
      <Text style={styles.hint}>
        Satellite of listed playgrounds only. Tap a pin or a card — I’m here. The map cannot add a
        place.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  map: {
    height: 240,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: palette.border,
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: palette.inkMuted,
  },
});
