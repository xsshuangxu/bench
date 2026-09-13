import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';

const RULES = [
  'You must already be at the venue — Bench is not a meetup scheduler.',
  'Keep talks short (about 15 minutes) and face-to-face.',
  'Never share children’s names, photos, or school details.',
  'Only coarse venue areas are shown — no precise GPS pins.',
  'Respect declines. No means no, immediately.',
];

export default function RulesScreen() {
  const { acceptRules } = useApp();

  return (
    <Screen scroll contentStyle={styles.content}>
      <HeroCopy
        title="Park bench rules"
        subtitle="A few norms so short business chats stay respectful around families."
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
