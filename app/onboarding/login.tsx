import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';

export default function LoginScreen() {
  const { demoLogin } = useApp();

  return (
    <Screen contentStyle={styles.content}>
      <Animated.View entering={FadeInRight.duration(450)}>
        <HeroCopy
          title="Sign in (demo)"
          subtitle="Demo login stays for this TestFlight. After you tap I’m here, GoodTen can show other open adults at the same venue when live presence is on. Sign in with Apple ships in the next native build for the store."
        />
        <View style={styles.card}>
          <Text style={styles.label}>Demo account</Text>
          <Text style={styles.email}>you@goodten.demo</Text>
          <Text style={styles.hint}>No password · no network required</Text>
        </View>
      </Animated.View>

      <View style={styles.footer}>
        <Button
          label="Continue with demo login"
          onPress={() => {
            demoLogin();
            router.push('/onboarding/rules');
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    justifyContent: 'space-between',
  },
  card: {
    backgroundColor: palette.white,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: palette.border,
    gap: 4,
  },
  label: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  email: {
    fontFamily: fonts.bodyBold,
    fontSize: 20,
    color: palette.ink,
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: palette.inkMuted,
    marginTop: 4,
  },
  footer: {
    paddingBottom: spacing.lg,
  },
});
