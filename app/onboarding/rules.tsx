import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';

const RULES = [
  'You should already be at the playground.',
  'Keep talks short (~10 minutes) and face-to-face.',
  'Don’t share children’s names, photos, or school details.',
  'Other people never see your exact location.',
  'Respect a decline immediately.',
  'Zero tolerance for harassment, hate, sexual content, or illegal activity. Use Block / Report; we review reports and may remove accounts.',
];

export default function RulesScreen() {
  const { acceptRules } = useApp();

  return (
    <Screen scroll contentStyle={styles.content}>
      <HeroCopy
        title="GoodTen rules"
        subtitle="A few norms for short talks at the playground."
      />

      <View style={styles.list}>
        {RULES.map((rule, i) => (
          <View key={rule} style={styles.row}>
            <Text style={styles.num}>{i + 1}</Text>
            <Text style={styles.rule}>{rule}</Text>
          </View>
        ))}
      </View>

      <Button
        label="I agree — continue"
        onPress={() => {
          acceptRules();
          router.push('/onboarding/profile');
        }}
        style={styles.cta}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
  },
  list: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: palette.white,
    borderRadius: 14,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: palette.border,
  },
  num: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: palette.leaf,
    width: 28,
  },
  rule: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: palette.ink,
  },
  cta: {
    marginTop: spacing.md,
  },
});
