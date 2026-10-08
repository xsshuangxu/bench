import { StyleSheet, Text, View } from 'react-native';

import { fonts, palette } from '@/constants/Theme';

type Props = {
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
};

export function ScreenHeader({ title, subtitle, trailing }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text
          style={styles.title}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}>
          {title}
        </Text>
        {trailing}
      </View>
      {subtitle ? (
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flex: 1,
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 32,
    color: palette.ink,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: palette.inkMuted,
  },
});
