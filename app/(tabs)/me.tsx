import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import { FEATURE_FLAGS } from '@/lib/featureFlags';
import { FREE_ENTITLEMENTS } from '@/lib/entitlements';

export default function MeScreen() {
  const {
    profile,
    remainingHere,
    remainingInviteCount,
    usage,
    contacts,
    blockedPeerIds,
    resetDemo,
    lastFeedbackAt,
  } = useApp();

  return (
    <Screen scroll>
      <HeroCopy
        brand
        title={profile?.headline ?? 'Your profile'}
        subtitle={profile?.bio}
      />

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{profile?.displayName ?? 'Demo adult'}</Text>
        <Text style={styles.topics}>{(profile?.topics ?? []).join(' · ')}</Text>
      </View>

      <Text style={styles.section}>Free entitlements</Text>
      <View style={styles.card}>
        <Text style={styles.row}>
          Here opens left: {remainingHere} / {FREE_ENTITLEMENTS.dailyHereOpens}
        </Text>
        <Text style={styles.row}>
          Invites left: {remainingInviteCount} / {FREE_ENTITLEMENTS.dailyInvites}
        </Text>
        <Text style={styles.row}>
          Used today — Here {usage.hereOpensUsed}, invites {usage.invitesUsed}
        </Text>
        <Text style={styles.row}>Mutual contacts: {contacts.length}</Text>
        {lastFeedbackAt ? (
          <Text style={styles.row}>Last feedback: {new Date(lastFeedbackAt).toLocaleString()}</Text>
        ) : null}
      </View>

      <Text style={styles.section}>Safety</Text>
      <View style={styles.card}>
        <Text style={styles.row}>Blocked people: {blockedPeerIds.length}</Text>
        <Text style={styles.hint}>
          Block and report are available on invite/meet flows. Account deletion will land with real auth
          (Milestone 1). Children stay invisible — we never store child identity.
        </Text>
      </View>

      <Text style={styles.section}>Feature flags (default off)</Text>
      <View style={styles.card}>
        {Object.entries(FEATURE_FLAGS).map(([key, value]) => (
          <Text key={key} style={styles.row}>
            {key}: {value ? 'ON' : 'off'}
          </Text>
        ))}
        <Text style={styles.hint}>NoOp AI is active. Core flows work with every AI flag off.</Text>
      </View>

      <Button
        label="Reset demo"
        variant="secondary"
        onPress={() => {
          resetDemo();
          router.replace('/onboarding/welcome');
        }}
        style={styles.reset}
      />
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
  cardTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 18,
    color: palette.ink,
  },
  topics: {
    fontFamily: fonts.body,
    color: palette.inkMuted,
  },
  section: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  row: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: palette.ink,
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: palette.inkMuted,
    marginTop: 4,
    lineHeight: 19,
  },
  reset: {
    marginTop: spacing.lg,
    marginBottom: spacing.xl,
  },
});
