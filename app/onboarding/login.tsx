import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import * as AppleAuthentication from 'expo-apple-authentication';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import { isAppleAuthAvailable } from '@/lib/appleAuth';

export default function LoginScreen() {
  const { demoLogin, appleLogin } = useApp();
  const [appleReady, setAppleReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    isAppleAuthAvailable().then((ok) => {
      if (!cancelled) setAppleReady(ok);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const continueDemo = () => {
    demoLogin();
    router.push('/onboarding/rules');
  };

  const continueApple = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await appleLogin();
    setBusy(false);
    if (result.ok) {
      router.push('/onboarding/rules');
      return;
    }
    if (result.reason) setError(result.reason);
  };

  return (
    <Screen contentStyle={styles.content}>
      <Animated.View entering={FadeInRight.duration(450)}>
        <HeroCopy
          title="Sign in"
          subtitle="Sign in with Apple is in this source for the next native build. Demo login stays for this TestFlight until that IPA and the Apple provider are on."
        />
        <View style={styles.card}>
          <Text style={styles.label}>GoodTen</Text>
          <Text style={styles.email}>Apple ID or demo</Text>
          <Text style={styles.hint}>
            We do not post your Apple email on a peer card. Matching is still the same playground.
          </Text>
        </View>
      </Animated.View>

      <View style={styles.footer}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {Platform.OS === 'ios' && appleReady ? (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={14}
            style={styles.appleButton}
            onPress={() => {
              void continueApple();
            }}
          />
        ) : null}
        <Button
          label="Continue with demo login"
          variant={appleReady ? 'secondary' : 'primary'}
          onPress={continueDemo}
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
    gap: spacing.md,
  },
  appleButton: {
    width: '100%',
    height: 52,
  },
  error: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: palette.danger,
  },
});
