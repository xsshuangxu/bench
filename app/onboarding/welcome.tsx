import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';

export default function WelcomeScreen() {
  const { setOnboardingStep } = useApp();

  return (
    <Screen contentStyle={styles.content}>
      <Animated.View entering={FadeInDown.duration(700)} style={styles.heroArt}>
        <View style={styles.benchSeat} />
        <View style={styles.benchLegLeft} />
        <View style={styles.benchLegRight} />
        <View style={styles.grass} />
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(200).duration(600)}>
        <HeroCopy
          brand
          title="Short talks at the park — while you’re already here."
          subtitle="Bench helps parents already at a playground start a brief face-to-face business conversation. No child profiles. No precise coordinates."
        />
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(400).duration(600)} style={styles.footer}>
        <Text style={styles.note}>iOS-first demo · mock backend · free tier</Text>
        <Button
          label="Get started"
          onPress={() => {
            setOnboardingStep('age');
            router.push('/onboarding/age');
          }}
        />
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: 'space-between',
  },
  heroArt: {
    height: 180,
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
    justifyContent: 'flex-end',
  },
  benchSeat: {
    height: 18,
    borderRadius: 8,
    backgroundColor: palette.wood,
    marginHorizontal: 24,
    zIndex: 2,
  },
  benchLegLeft: {
    position: 'absolute',
    left: 48,
    bottom: 28,
    width: 10,
    height: 36,
    borderRadius: 4,
    backgroundColor: palette.wood,
  },
  benchLegRight: {
    position: 'absolute',
    right: 48,
    bottom: 28,
    width: 10,
    height: 36,
    borderRadius: 4,
    backgroundColor: palette.wood,
  },
  grass: {
    height: 28,
    borderRadius: 20,
    backgroundColor: palette.moss,
    opacity: 0.55,
    marginTop: -4,
  },
  footer: {
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  note: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: palette.inkMuted,
    textAlign: 'center',
  },
});
