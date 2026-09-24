import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';

export default function AgeGateScreen() {
  const { confirmAge } = useApp();

  return (
    <Screen contentStyle={styles.content}>
      <Animated.View entering={FadeIn.duration(500)}>
        <HeroCopy
          title="Adults only (18+)"
          subtitle="GoodTen is for parents and caregivers who are already at a playground. We never collect children’s identity data."
        />
        <View style={styles.box}>
          <Text style={styles.boxText}>
            By continuing you confirm you are 18 or older and that any conversation you start is between adults.
          </Text>
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <Button
          label="I am 18 or older"
          onPress={() => {
            confirmAge();
            router.push('/onboarding/login');
          }}
        />
        <Button label="Go back" variant="ghost" onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: 'space-between',
  },
  box: {
    backgroundColor: palette.white,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: palette.border,
  },
  boxText: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: palette.ink,
  },
  footer: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
});
