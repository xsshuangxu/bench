import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';

export default function ConnectionsScreen() {
  const { connections, contacts, startMeet } = useApp();

  return (
    <Screen scroll>
      <HeroCopy
        title="Connections"
        subtitle="Short venue sessions and mutual keep-in-touch contacts. Face-to-face first — no chat feed."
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
              <Text style={styles.name}>{c.peerName}</Text>
              <Text style={styles.meta}>
                {c.venueName} · {c.topic}
              </Text>
              <Text style={styles.status}>Status: {c.status}</Text>
              {c.status === 'accepted' ? (
                <Pressable
                  style={styles.cta}
                  onPress={() => {
                    const session = startMeet(c.id);
                    if (session) router.push(`/meet/${c.id}`);
                  }}>
                  <Text style={styles.ctaText}>Start meet</Text>
                </Pressable>
              ) : null}
              {c.status === 'completed' ? (
                <Text style={styles.done}>Completed · thanks for the feedback</Text>
              ) : null}
            </View>
          ))}
        </View>
      )}

      <Text style={[styles.section, styles.sectionSpaced]}>Keep in touch</Text>
      {contacts.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyBody}>
            Mutual “Keep in touch” after a meet appears here. One-sided requests do not create a contact.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {contacts.map((c) => (
            <View key={c.peerId} style={styles.card}>
              <Text style={styles.name}>{c.peerName}</Text>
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
  name: {
    fontFamily: fonts.bodyBold,
    fontSize: 17,
    color: palette.ink,
  },
  meta: {
    fontFamily: fonts.body,
    color: palette.inkMuted,
  },
  status: {
    fontFamily: fonts.bodySemi,
    color: palette.moss,
    marginTop: 6,
    textTransform: 'capitalize',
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
