import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import { overlapTopics } from '@/lib/mockData';
import { findInvitePeer } from '@/lib/presenceHonesty';
import type { TopicSignal } from '@/types/bench';
import { formatTopicSignal, topicSignalKey } from '@/types/bench';

export default function InviteScreen() {
  const { peerId } = useLocalSearchParams<{ peerId: string }>();
  const {
    sendInvite,
    sessionTopics,
    topicSignalsByPeer,
    toggleTopicSignal,
    signalNotice,
    clearSignalNotice,
    blockPeer,
    reportPeer,
    adultsHere,
  } = useApp();
  const peer = useMemo(() => findInvitePeer(peerId, adultsHere), [peerId, adultsHere]);
  const overlap = useMemo(
    () => (peer ? overlapTopics(sessionTopics, peer.willingTopics) : []),
    [peer, sessionTopics],
  );
  const selected = peer ? (topicSignalsByPeer[peer.id] ?? []) : [];
  const selectedKeys = useMemo(
    () => new Set(selected.map(topicSignalKey)),
    [selected],
  );
  const [message, setMessage] = useState<string | null>(null);
  const [sentId, setSentId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  if (!peer) {
    return (
      <Screen>
        <HeroCopy title="Person not found" subtitle="They may have closed Here." />
        <Button label="Back to Here" onPress={() => router.back()} />
      </Screen>
    );
  }

  const toggle = (signal: TopicSignal) => toggleTopicSignal(peer, signal);

  return (
    <Screen scroll>
      <HeroCopy
        title={`Invite ${peer.handle}`}
        subtitle="Choose what you want to talk about."
      />

      <View style={styles.card}>
        <Text style={styles.metaLine}>
          {peer.handle} · 还有{peer.availabilityMinutes}分钟 · {peer.languages.join('/')}
        </Text>
        {peer.identityChecked ? (
          <Text style={styles.checked}>✓ Identity checked</Text>
        ) : null}
      </View>

      {signalNotice ? (
        <Pressable style={styles.notice} onPress={clearSignalNotice}>
          <Text style={styles.noticeText}>{signalNotice}</Text>
          <Text style={styles.noticeDismiss}>Tap to dismiss</Text>
        </Pressable>
      ) : null}

      <Text style={styles.label}>愿意聊 · tip them</Text>
      <View style={styles.chipRow}>
        {peer.willingTopics.map((label) => {
          const signal: TopicSignal = { kind: 'willing', label };
          const on = selectedKeys.has(topicSignalKey(signal));
          return (
            <Pressable
              key={`w-${label}`}
              onPress={() => toggle(signal)}
              style={[styles.chip, on && styles.chipOn]}>
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {peer.canShare ? (
        <>
          <Text style={styles.label}>可以分享 · tip them</Text>
          <View style={styles.chipRow}>
            {(() => {
              const signal: TopicSignal = { kind: 'canShare', label: peer.canShare! };
              const on = selectedKeys.has(topicSignalKey(signal));
              return (
                <Pressable
                  onPress={() => toggle(signal)}
                  style={[styles.chip, on && styles.chipOn]}>
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{peer.canShare}</Text>
                </Pressable>
              );
            })()}
          </View>
        </>
      ) : null}

      {selected.length > 0 ? (
        <View style={styles.overlapCard}>
          <Text style={styles.overlapTitle}>They’ll see you pointed at</Text>
          <Text style={styles.overlapBody}>
            {selected.map(formatTopicSignal).join(' · ')}
          </Text>
        </View>
      ) : (
        <Text style={styles.softNote}>
          Select at least one tip so the invite has a clear talk anchor.
        </Text>
      )}

      {overlap.length > 0 ? (
        <Text style={styles.softNote}>Overlap with you · {overlap.join(' · ')}</Text>
      ) : null}

      {message ? <Text style={styles.message}>{message}</Text> : null}

      {!sentId ? (
        <Button
          label={sending ? 'Sending…' : 'Invite for 10 minutes'}
          disabled={sending}
          onPress={async () => {
            setSending(true);
            const result = await sendInvite(peer, selected);
            setSending(false);
            if (!result.ok) {
              setMessage(result.reason ?? 'Could not send');
              return;
            }
            setSentId(result.connectionId ?? null);
            setMessage('Invite sent. They accept on their phone.');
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
          disabled={sending}
          onPress={() => {
            void (async () => {
              setSending(true);
              const result = await blockPeer(peer.id);
              setSending(false);
              if (!result.ok) {
                setMessage(result.reason ?? 'Could not block.');
                return;
              }
              setMessage('Blocked. They won’t appear here again.');
              setTimeout(() => router.replace('/(tabs)/here'), 600);
            })();
          }}
        />
        <Button
          label="Report"
          variant="ghost"
          disabled={sending}
          onPress={() => {
            void (async () => {
              setSending(true);
              const result = await reportPeer(peer.id, 'objectionable_or_unsafe');
              setSending(false);
              if (!result.ok) {
                setMessage(result.reason ?? 'Could not report.');
                return;
              }
              setMessage('Report sent. Our team will review it.');
            })();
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
  checked: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.moss,
  },
  notice: {
    backgroundColor: palette.mistDeep,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.leaf,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 4,
  },
  noticeText: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: palette.leafDeep,
  },
  noticeDismiss: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: palette.inkMuted,
  },
  label: {
    fontFamily: fonts.bodySemi,
    color: palette.inkMuted,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.sm,
  },
  chip: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.white,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  chipOn: {
    backgroundColor: palette.leaf,
    borderColor: palette.leaf,
  },
  chipText: {
    fontFamily: fonts.bodySemi,
    color: palette.ink,
  },
  chipTextOn: {
    color: palette.white,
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
