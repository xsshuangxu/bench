import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { fonts, palette, spacing } from '@/constants/Theme';

type Tone = 'active' | 'pending' | 'neutral' | 'done' | 'quiet';

const TONE_STYLES: Record<Tone, { bg: string; fg: string }> = {
  active: { bg: palette.leaf, fg: palette.white },
  pending: { bg: palette.woodSoft, fg: palette.ink },
  neutral: { bg: palette.mistDeep, fg: palette.leafDeep },
  done: { bg: palette.mist, fg: palette.inkMuted },
  quiet: { bg: palette.sky, fg: palette.inkMuted },
};

type Props = {
  label: string;
  tone?: Tone;
  style?: ViewStyle;
};

export function StatusBadge({ label, tone = 'neutral', style }: Props) {
  const colors = TONE_STYLES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }, style]}>
      <Text style={[styles.text, { color: colors.fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
  },
  text: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 0.2,
  },
});
