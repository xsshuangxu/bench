import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';

export default function MeetScreen() {
  const { connectionId } = useLocalSearchParams<{ connectionId: string }>();
  const { connections, meetSession, startMeet } = useApp();
  const connection = useMemo(
    () => connections.find((c) => c.id === connectionId),
    [connections, connectionId],
  );
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!connection) return;
    if (!meetSession || meetSession.connectionId !== connection.id) {
      startMeet(connection.id);
    }
  }, [connection, meetSession, startMeet]);

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);

  if (!connection) {
    return (
      <Screen>
        <HeroCopy title="Meet not found" />
        <Button label="Back" onPress={() => router.back()} />
      </Screen>
    );
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <Screen scroll contentStyle={styles.content}>
      <Animated.View entering={FadeIn.duration(500)}>
        <HeroCopy
          title={`Meeting ${connection.peerName}`}
          subtitle={`${connection.venueName} · ${connection.topic}. Keep it brief and in person.`}
        />
      </Animated.View>

      <View style={styles.timerCard}>
        <Text style={styles.timerLabel}>Elapsed</Text>
        <Text style={styles.timer}>
          {mm}:{ss}
        </Text>
        <Text style={styles.hint}>Suggested window ~10 minutes</Text>
      </View>

      <View style={styles.tips}>
        <Text style={styles.tip}>• Stay near the play area — don’t wander off alone.</Text>
        <Text style={styles.tip}>• No child details. Adult topics only.</Text>
        <Text style={styles.tip}>• End courteously when time’s up.</Text>
      </View>

      <Button
        label="End meet & leave feedback"
        onPress={() => {
          const sessionId = meetSession?.id;
          if (sessionId) router.push(`/feedback/${sessionId}`);
          else router.replace('/(tabs)/connections');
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
  timerCard: {
    alignItems: 'center',
    backgroundColor: palette.white,
    borderRadius: 20,
    paddingVertical: spacing.lg,
    borderWidth: 1,
    borderColor: palette.border,
    marginVertical: spacing.md,
  },
  timerLabel: {
    fontFamily: fonts.bodySemi,
    color: palette.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontSize: 12,
  },
  timer: {
    fontFamily: fonts.display,
    fontSize: 48,
    color: palette.leafDeep,
    marginVertical: 8,
  },
  hint: {
    fontFamily: fonts.body,
    color: palette.inkMuted,
  },
  tips: {
    gap: 8,
    marginBottom: spacing.lg,
  },
  tip: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: palette.ink,
    lineHeight: 22,
  },
  cta: {
    marginBottom: spacing.lg,
  },
});