import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { StatusBadge } from '@/components/ui/StatusBadge';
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
  const [meetError, setMeetError] = useState<string | null>(null);

  useEffect(() => {
    if (!connection) return;
    if (meetSession && meetSession.connectionId === connection.id) return;
    let cancelled = false;
    void startMeet(connection.id).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setMeetError(result.reason ?? 'Could not start meet.');
      }
    });
    return () => {
      cancelled = true;
    };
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

  const session =
    meetSession?.connectionId === connection.id ? meetSession : null;
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  const suggestedLeft = Math.max(0, 10 * 60 - seconds);
  const leftMm = String(Math.floor(suggestedLeft / 60)).padStart(2, '0');
  const leftSs = String(suggestedLeft % 60).padStart(2, '0');

  return (
    <Screen scroll contentStyle={styles.content}>
      <Animated.View entering={FadeIn.duration(500)}>
        <StatusBadge label="Meet in progress" tone="active" style={styles.topBadge} />
        <HeroCopy
          title={`Meeting ${connection.peerFirstName}`}
          subtitle="Find each other near the play area."
        />
      </Animated.View>

      {meetError ? <Text style={styles.meetError}>{meetError}</Text> : null}

      <View style={styles.timerCard}>
        <Text style={styles.timerLabel}>Elapsed</Text>
        <Text style={styles.timer}>
          {mm}:{ss}
        </Text>
        <Text style={styles.hint}>Suggested window ~10 minutes</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Find each other</Text>
        <Text style={styles.cardBody}>
          First name: {connection.peerFirstName}
        </Text>
        {session?.clothingCue ? (
          <Text style={styles.cardBody}>Look for: {session.clothingCue}</Text>
        ) : (
          <Text style={styles.cardMeta}>No clothing cue shared — stay near the play area.</Text>
        )}
        <Text style={styles.cardMeta}>Meet at {connection.venueName}</Text>
        {session?.softBackground ? (
          <Text style={styles.cardMeta}>{session.softBackground}</Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Talk anchors</Text>
        {(session?.signals?.length ?? connection.signals?.length) ? (
          (session?.signals ?? connection.signals).map((s) => (
            <Text key={`${s.kind}-${s.label}`} style={styles.cardBody}>
              {s.kind === 'willing' ? '愿意聊' : '可以分享'} · {s.label}
            </Text>
          ))
        ) : (
          <Text style={styles.cardBody}>{connection.topic}</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Suggested opener</Text>
        <Text style={styles.cardBody}>
          {session?.suggestedOpener ?? `Got ~10 minutes for ${connection.topic}?`}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Meet window</Text>
        <Text style={styles.cardBody}>
          Suggested remaining: {leftMm}:{leftSs}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Safety reminder</Text>
        <Text style={styles.cardBody}>
          Stay near the play area. Don’t share children’s details.
        </Text>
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
  topBadge: {
    marginBottom: spacing.sm,
  },
  meetError: {
    fontFamily: fonts.body,
    color: palette.danger,
    marginBottom: spacing.md,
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
  card: {
    backgroundColor: palette.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.border,
    padding: spacing.lg,
    gap: 4,
    marginBottom: spacing.md,
  },
  cardTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    color: palette.ink,
  },
  cardBody: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: palette.ink,
  },
  cardMeta: {
    marginTop: 4,
    fontFamily: fonts.body,
    fontSize: 13,
    color: palette.inkMuted,
  },
  cta: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
});
