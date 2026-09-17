import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import { FEATURE_FLAGS } from '@/lib/featureFlags';
import { FREE_ENTITLEMENTS, isDemoUnlimited } from '@/lib/entitlements';

type Row = { label: string; value: string; muted?: boolean };

function SettingsBlock({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <>
      <Text style={styles.section}>{title}</Text>
      <View style={styles.card}>
        {rows.map((row, index) => (
          <View
            key={row.label}
            style={[styles.rowItem, index < rows.length - 1 && styles.rowBorder]}>
            <Text style={styles.rowLabel}>{row.label}</Text>
            <Text style={[styles.rowValue, row.muted && styles.rowMuted]}>{row.value}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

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

  const unlimited = isDemoUnlimited();

  return (
    <Screen scroll>
      <HeroCopy
        brand
        title={profile ? `${profile.handle} · ${profile.firstName}` : 'Demo adult'}
        subtitle={
          profile
            ? `${profile.languages.join(' / ')} · match on topics, not titles`
            : 'Session intents · Identity checked'
        }
      />

      <SettingsBlock
        title="Account"
        rows={[
          { label: 'Handle (Layer 2)', value: profile?.handle ?? '—' },
          { label: 'First name (Layer 3)', value: profile?.firstName ?? '—' },
          { label: 'Languages', value: (profile?.languages ?? []).join(' · ') || '—' },
          {
            label: '愿意聊',
            value: (profile?.willingTopics ?? []).join(' · ') || '—',
          },
          {
            label: '可以分享',
            value: profile?.canShare || '—',
            muted: true,
          },
          {
            label: '想听听',
            value: profile?.wantToHear || '—',
            muted: true,
          },
          { label: 'Peer trust mark', value: 'Identity checked', muted: true },
        ]}
      />

      <SettingsBlock
        title={unlimited ? 'Entitlements (demo unlimited)' : 'Free entitlements'}
        rows={[
          {
            label: 'Here opens left',
            value: unlimited
              ? 'Unlimited (dev)'
              : `${remainingHere} / ${FREE_ENTITLEMENTS.dailyHereOpens}`,
          },
          {
            label: 'Invites left',
            value: unlimited
              ? 'Unlimited (dev)'
              : `${remainingInviteCount} / ${FREE_ENTITLEMENTS.dailyInvites}`,
          },
          {
            label: 'Used today',
            value: `Here ${usage.hereOpensUsed} · invites ${usage.invitesUsed}`,
          },
          { label: 'Mutual contacts', value: String(contacts.length) },
          {
            label: 'Last feedback',
            value: lastFeedbackAt ? new Date(lastFeedbackAt).toLocaleString() : 'None yet',
            muted: true,
          },
        ]}
      />

      <SettingsBlock
        title="Privacy & safety"
        rows={[
          { label: 'Blocked people', value: String(blockedPeerIds.length) },
          {
            label: 'Child data',
            value: 'Never collected',
            muted: true,
          },
          {
            label: 'Coordinates to peers',
            value: 'Never shared',
            muted: true,
          },
          {
            label: 'Account deletion',
            value: 'With real auth (M1)',
            muted: true,
          },
        ]}
      />

      <SettingsBlock
        title="Feature flags"
        rows={Object.entries(FEATURE_FLAGS).map(([key, value]) => ({
          label: key,
          value: value ? 'ON' : 'off',
          muted: !value,
        }))}
      />

      <Text style={styles.hint}>
        Demo entitlements are unlimited while developing. NoOp AI stays on; referral tabs and public
        activity feeds stay out of GoodTen. Use Reset demo to clear local mock state.
      </Text>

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
  section: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  card: {
    backgroundColor: palette.white,
    borderRadius: 16,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: palette.border,
    marginBottom: spacing.md,
  },
  rowItem: {
    paddingVertical: spacing.md,
    gap: 4,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  rowLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: palette.ink,
  },
  rowValue: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: palette.ink,
    lineHeight: 20,
  },
  rowMuted: {
    color: palette.inkMuted,
  },
  hint: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: palette.inkMuted,
    lineHeight: 19,
    marginBottom: spacing.md,
  },
  reset: {
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
});
