import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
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
    deleteAccount,
    lastFeedbackAt,
  } = useApp();

  const unlimited = isDemoUnlimited();
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = () => {
    Alert.alert(
      'Delete account?',
      'This removes your GoodTen sign-in and the session on this phone. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setDeleting(true);
            void deleteAccount()
              .catch(() => undefined)
              .finally(() => {
                setDeleting(false);
                router.replace('/onboarding/welcome');
              });
          },
        },
      ],
    );
  };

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
        title="This visit"
        rows={[
          {
            label: 'Here opens left',
            value: unlimited
              ? 'No daily cap'
              : `${remainingHere} / ${FREE_ENTITLEMENTS.dailyHereOpens}`,
          },
          {
            label: 'Invites left',
            value: unlimited
              ? 'No daily cap'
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
            value: 'Me → Delete account',
            muted: true,
          },
        ]}
      />

      <Text style={styles.hint}>
        No child data. Other people never see your coordinates. Delete account removes the Apple /
        anonymous sign-in on our servers and clears this phone.
      </Text>

      <Button
        label={deleting ? 'Deleting…' : 'Delete account'}
        variant="danger"
        disabled={deleting}
        onPress={confirmDelete}
      />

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
