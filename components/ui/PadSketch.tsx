import { StyleSheet, Text, View } from 'react-native';

import { fonts, palette } from '@/constants/Theme';
import { layoutSketch, type SketchPad } from '@/lib/venueSketch';

const SIZE = 220;

export function PadSketch({ pads }: { pads: SketchPad[] }) {
  if (pads.length < 1) return null;
  const layout = layoutSketch(pads, SIZE);

  return (
    <View style={styles.wrap} accessibilityLabel="Nearby pads relative to this phone">
      <Text style={styles.kicker}>From this phone · not shared</Text>
      <View style={[styles.board, { width: SIZE, height: SIZE }]}>
        <View style={styles.ring} />
        <View style={[styles.you, { left: layout.user.x - 7, top: layout.user.y - 7 }]} />
        <Text style={[styles.youLabel, { left: layout.user.x - 16, top: layout.user.y + 8 }]}>
          You
        </Text>
        {layout.pads.map((pad) => (
          <View key={pad.id} style={[styles.padWrap, { left: pad.x - 6, top: pad.y - 6 }]}>
            <View style={styles.padDot} />
            <Text style={styles.padLabel} numberOfLines={2}>
              {pad.label}
            </Text>
          </View>
        ))}
      </View>
      <Text style={styles.hint}>
        Closer on this sketch is closer to you. Tap the card for the pad you are standing on.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 16,
  },
  kicker: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: palette.wood,
    marginBottom: 8,
  },
  board: {
    alignSelf: 'center',
    backgroundColor: palette.mist,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.border,
    overflow: 'hidden',
  },
  ring: {
    position: 'absolute',
    left: 28,
    top: 28,
    right: 28,
    bottom: 28,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.mistDeep,
  },
  you: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: palette.leaf,
    borderWidth: 2,
    borderColor: palette.white,
  },
  youLabel: {
    position: 'absolute',
    width: 32,
    textAlign: 'center',
    fontFamily: fonts.bodyBold,
    fontSize: 10,
    color: palette.leafDeep,
  },
  padWrap: {
    position: 'absolute',
    width: 88,
    marginLeft: -38,
    alignItems: 'center',
  },
  padDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: palette.wood,
  },
  padLabel: {
    marginTop: 2,
    fontFamily: fonts.bodySemi,
    fontSize: 10,
    lineHeight: 12,
    color: palette.ink,
    textAlign: 'center',
  },
  hint: {
    marginTop: 8,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: palette.inkMuted,
  },
});
