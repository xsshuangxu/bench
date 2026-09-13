import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import { MOCK_ADULTS } from '@/lib/mockData';

export default function InviteScreen() {
  const { peerId } = useLocalSearchParams<{ peerId: string }>();
  const { sendInvite, remainingInviteCount, blockPeer, reportPeer } = useApp();
  const peer = useMemo(() => MOCK_ADULTS.find((a) => a.id === peerId), [peerId]);
  const [topic, setTopic] = useState(peer?.topics[0] ?? 'Partnerships');
  const [message, setMessage] = useState<string | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);

  if (!peer) {
    return (
      <Screen>
        <HeroCopy title="Person not found" subtitle="They may have closed Here." />
        <Button label="Back to Here" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <HeroCopy
        title={`Invite ${peer.displayName}`}
        subtitle="Propose a short face-to-face talk at this venue. They’ll see your adult profile only."
      />

      <View style={styles.card}>
        <Text style={styles.headline}>{peer.headline}</Text>
        <Text style={styles.meta}>~{peer.availabilityMinutes} min available</Text>
        <Text style={styles.meta}>Topics: {peer.topics.join(', ')}</Text>
      </View>

      <Text style={styles.label}>Suggested topic</Text>
      <View style={styles.topics}>
        {peer.topics.map((t) => (
          <Button
            key={t}
            label={t}
            variant={topic === t ? 'primary' : 'secondary'}
            onPress={() => setTopic(t)}
            style={styles.topicBtn}
          />
        ))}
      </View>

      <Text style={styles.quota}>{remainingInviteCount} free invites left today</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}

      {!sentId ? (
        <Button
          label="Invite for 10 minutes"
          onPress={() => {
            const result = sendInvite(peer, topic);
            if (!result.ok) {
              setMessage(result.reason ?? 'Could not send');
              return;
            }
            setSentId(result.connectionId ?? null);
            setMessage('Invite sent. In this demo they usually accept within a second.');
          }}
        />
      ) : (
        <Button
          label="View Connections"
          onPress={() => router.replace('/(tabs)/connections')}
        />
      )}

      <View style={styles.safety}>
        <Button
          label="Block this person"
          variant="ghost"
          onPress={() => {
            blockPeer(peer.id);
            setMessage('Blocked. They won’t appear in Here for this demo.');
            setTimeout(() => router.replace('/(tabs)/here'), 600);
          }}
        />
        <Button
          label="Report"
          variant="ghost"
          onPress={() => {
            reportPeer(peer.id, 'demo_report');
            setMessage('Report recorded locally for this demo. No child data is collected.');
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.white,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: palette.border,
    gap: 4,
    marginBottom: spacing.lg,
  },
  headline: {
    fontFamily: fonts.bodyBold,
    fontSize: 17,
    color: palette.ink,
  },
  meta: {
    fontFamily: fonts.body,
    color: palette.inkMuted,
  },
  label: {
    fontFamily: fonts.bodySemi,
    color: palette.inkMuted,
    marginBottom: spacing.sm,
  },
  topics: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  topicBtn: {
    minHeight: 44,
  },
  quota: {
    fontFamily: fonts.bodySemi,
    color: palette.leafDeep,
    marginBottom: spacing.sm,
  },
  message: {
    fontFamily: fonts.body,
    color: palette.inkMuted,
    marginBottom: spacing.md,
  },
  safety: {
    marginTop: spacing.xl,
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
});
