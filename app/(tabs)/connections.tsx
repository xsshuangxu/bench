import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import type { ConnectionStatus } from '@/types/bench';

function statusTone(status: ConnectionStatus) {
  switch (status) {
    case 'accepted':
      return 'active' as const;
    case 'pending':
      return 'pending' as const;
    case 'completed':
      return 'done' as const;
    default:
      return 'neutral' as const;
  }
}

function statusLabel(status: ConnectionStatus, inbound?: boolean) {
  switch (status) {
    case 'accepted':
      return 'Ready to meet';
    case 'pending':
      return inbound ? 'They invited you' : 'Invite pending';
    case 'completed':
      return 'Completed';
    case 'declined':
      return 'Declined';
    default:
      return status;
  }
}

export default function ConnectionsScreen() {
  const { connections, contacts, acceptInvite, startMeet } = useApp();

  return (
    <Screen scroll>
      <HeroCopy
        title="Connections"
        subtitle="Invites and people you chose to keep in touch with."
      />

      <Text style={styles.section}>This visit</Text>
      {connections.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No sessions yet</Text>
          <Text style={styles.emptyBody}>
            Open Here at your venue, then invite another adult for about 10 minutes.
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/here')}>
            <Text style={styles.link}>Go to Here</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.list}>
          {connections.map((c) => (
            <View key={c.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.name}>
                  {c.status === 'pending' ? c.peerHandle : c.peerFirstName}
                </Text>
                <StatusBadge label={statusLabel(c.status, c.inbound)} tone={statusTone(c.status)} />
              </View>
              <Text style={styles.meta}>
                {c.venueName}
                {c.signals?.length
                  ? ` · ${c.signals.map((s) => s.label).join(' · ')}`
                  : c.topic
                    ? ` · ${c.topic}`
                    : ''}
              </Text>
              {c.signals?.length ? (
                <Text style={styles.signals}>
                  Tips they saw ·{' '}
                  {c.signals
                    .map((s) =>
                      s.kind === 'willing' ? `愿意聊 · ${s.label}` : `可以分享 · ${s.label}`,
                    )
                    .join(' · ')}
                </Text>
              ) : null}
              {c.status === 'pending' && c.inbound ? (
                <Pressable style={styles.cta} onPress={() => void acceptInvite(c.id)}>
                  <Text style={styles.ctaText}>Accept</Text>
                </Pressable>
              ) : null}
              {c.status === 'pending' && !c.inbound ? (
                <Text style={styles.done}>Waiting for them to accept on their phone</Text>
              ) : null}
              {c.status === 'accepted' ? (
                <Pressable
                  style={styles.cta}
                  onPress={async () => {
                    const session = await startMeet(c.id);
                    if (session) router.push(`/meet/${c.id}`);
                  }}>
                  <Text style={styles.ctaText}>Start meet</Text>
                </Pressable>
              ) : null}
              {c.status === 'completed' ? (
                <Text style={styles.done}>Thanks for the feedback</Text>
              ) : null}
            </View>
          ))}
        </View>
      )}

      <Text style={[styles.section, styles.sectionSpaced]}>Keep in touch</Text>
      {contacts.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyBody}>
            People you both chose to keep in touch with will show here.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {contacts.map((c) => (
            <View key={c.peerId} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.name}>{c.peerName}</Text>
                <StatusBadge label="Mutual contact" tone="neutral" />
              </View>
              <Text style={styles.meta}>
                {c.venueName} · {c.topic}
              </Text>
              <Text style={styles.done}>
                Connected {new Date(c.createdAt).toLocaleDateString()}
              </Text>
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: spacing.sm,
  },
  sectionSpaced: {
    marginTop: spacing.xl,
  },
  empty: {
    backgroundColor: palette.white,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: palette.border,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 18,
    color: palette.ink,
  },
  emptyBody: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: palette.inkMuted,
  },
  link: {
    fontFamily: fonts.bodyBold,
    color: palette.leaf,
    marginTop: spacing.sm,
  },
  list: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: palette.white,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: palette.border,
    gap: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 2,
  },
  name: {
    flex: 1,
    fontFamily: fonts.bodyBold,
    fontSize: 17,
    color: palette.ink,
  },
  meta: {
    fontFamily: fonts.body,
    color: palette.inkMuted,
  },
  signals: {
    marginTop: 4,
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.leafDeep,
  },
  cta: {
    marginTop: spacing.md,
    alignSelf: 'flex-start',
    backgroundColor: palette.leaf,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  ctaText: {
    fontFamily: fonts.bodyBold,
    color: palette.white,
  },
  done: {
    marginTop: spacing.sm,
    fontFamily: fonts.body,
    color: palette.inkMuted,
  },
});
