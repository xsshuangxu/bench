import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import { MOCK_ADULTS, overlapTopics } from '@/lib/mockData';

export default function InviteScreen() {
  const { peerId } = useLocalSearchParams<{ peerId: string }>();
  const { sendInvite, remainingInviteCount, sessionTopics, blockPeer, reportPeer } = useApp();
  const peer = useMemo(() => MOCK_ADULTS.find((a) => a.id === peerId), [peerId]);
  const overlap = useMemo(
    () => (peer ? overlapTopics(sessionTopics, peer.willingTopics) : []),
    [peer, sessionTopics],
  );
  const [topic, setTopic] = useState(
    overlap[0] ?? peer?.willingTopics[0] ?? sessionTopics[0] ?? 'Partnerships',
  );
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

  const topicChoices = Array.from(
    new Set([...overlap, ...peer.willingTopics, ...sessionTopics]),
  ).slice(0, 6);

  return (
    <Screen scroll>
      <HeroCopy
        title={`Invite ${peer.handle}`}
        subtitle="Propose a ~10-minute face-to-face talk. They only see today’s conversation info — not your résumé."
      />

      <View style={styles.card}>
        <Text style={styles.metaLine}>
          {peer.handle} · 还有{peer.availabilityMinutes}分钟 · {peer.languages.join('/')}
        </Text>
        <Text style={styles.line}>
          <Text style={styles.labelInline}>愿意聊：</Text>
          {peer.willingTopics.join('、')}
        </Text>
        {peer.canShare ? (
          <Text style={styles.line}>
            <Text style={styles.labelInline}>可以分享：</Text>
            {peer.canShare}
          </Text>
        ) : null}
        {peer.wantToHear ? (
          <Text style={styles.line}>
            <Text style={styles.labelInline}>想听听：</Text>
            {peer.wantToHear}
          </Text>
        ) : null}
        {peer.identityChecked ? (
          <Text style={styles.checked}>✓ Identity checked</Text>
        ) : null}
      </View>

      {overlap.length > 0 ? (
        <View style={styles.overlapCard}>
          <Text style={styles.overlapTitle}>You both marked</Text>
          <Text style={styles.overlapBody}>{overlap.join(' · ')}</Text>
        </View>
      ) : (
        <Text style={styles.softNote}>
          No exact topic overlap yet — pick a shared angle carefully, or go back and add a topic.
        </Text>
      )}

      <Text style={styles.label}>Talk about</Text>
      <View style={styles.topics}>
        {topicChoices.map((t) => (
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
    gap: 6,
    marginBottom: spacing.md,
  },
  metaLine: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    color: palette.ink,
  },
  line: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: palette.ink,
  },
  labelInline: {
    fontFamily: fonts.bodySemi,
    color: palette.inkMuted,
  },
  checked: {
    marginTop: 4,
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.moss,
  },
  overlapCard: {
    backgroundColor: palette.mistDeep,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 4,
  },
  overlapTitle: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: palette.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  overlapBody: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    color: palette.leafDeep,
  },
  softNote: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: palette.inkMuted,
    marginBottom: spacing.md,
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
