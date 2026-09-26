import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';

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
  const { profile, blockedPeerIds, deleteAccount } = useApp();
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = () => {
    Alert.alert(
      'Delete account?',
      'This removes your sign-in from this phone. It cannot be undone.',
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
        title={profile ? `${profile.handle} · ${profile.firstName}` : 'You'}
        subtitle={profile?.languages.join(' / ') || undefined}
      />

      <SettingsBlock
        title="Account"
        rows={[
          { label: 'Handle', value: profile?.handle ?? '—' },
          { label: 'First name', value: profile?.firstName ?? '—' },
          { label: 'Languages', value: (profile?.languages ?? []).join(' · ') || '—' },
          {
            label: '愿意聊',
            value: (profile?.willingTopics ?? []).join(' · ') || '—',
          },
          ...(profile?.canShare
            ? [{ label: '可以分享', value: profile.canShare, muted: true }]
            : []),
          ...(profile?.wantToHear
            ? [{ label: '想听听', value: profile.wantToHear, muted: true }]
            : []),
          { label: 'Blocked', value: String(blockedPeerIds.length) },
        ]}
      />

      <Button
        label={deleting ? 'Deleting…' : 'Delete account'}
        variant="danger"
        disabled={deleting}
        onPress={confirmDelete}
        style={styles.delete}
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
  delete: {
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
});
