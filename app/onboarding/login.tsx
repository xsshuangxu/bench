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
          subtitle="Use Apple to save your session."
        />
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
          label="Continue without Apple"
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
