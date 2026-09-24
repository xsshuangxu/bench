import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

import { fonts, palette, spacing } from '@/constants/Theme';

type Props = {
  brand?: boolean;
  title: string;
  subtitle?: string;
  titleStyle?: StyleProp<TextStyle>;
};

export function HeroCopy({ brand, title, subtitle, titleStyle }: Props) {
  return (
    <View style={styles.wrap}>
      {brand ? <Text style={styles.brand}>GoodTen</Text> : null}
      <Text style={[styles.title, brand && styles.titleUnderBrand, titleStyle]}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  brand: {
    fontFamily: fonts.display,
    fontSize: 44,
    lineHeight: 50,
    color: palette.leafDeep,
    letterSpacing: -0.5,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 34,
    color: palette.ink,
  },
  titleUnderBrand: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: fonts.bodySemi,
    color: palette.inkMuted,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: palette.inkMuted,
    maxWidth: 360,
  },
});
