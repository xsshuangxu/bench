import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';

type Row = { label: string; value: string; muted?: boolean };

const PRIVACY_URL = 'https://goodten.app/privacy';
const SUPPORT_URL = 'https://goodten.app/support';
const SUPPORT_EMAIL = 'hello@goodten.app';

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

async function openExternal(url: string) {
  if (Platform.OS === 'web') {
    await Linking.openURL(url);
    return;
  }
  await WebBrowser.openBrowserAsync(url);
}

export default function MeScreen() {
  const { profile, blockedPeerIds, deleteAccount } = useApp();
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = () => {
    Alert.alert(
      'Delete account?',
      'This removes your GoodTen account and sign-in from this phone. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setDeleting(true);
            void deleteAccount()
              .then((result) => {
                if (!result.ok) {
                  Alert.alert(
                    'Could not delete',
                    result.reason ?? 'Try again when you have a connection.',
                  );
                  return;
                }
                router.replace('/onboarding/welcome');
              })
              .finally(() => {
                setDeleting(false);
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

      <Text style={styles.section}>Safety & help</Text>
      <View style={styles.card}>
        <Pressable
          style={[styles.linkRow, styles.rowBorder]}
          onPress={() => void openExternal(PRIVACY_URL)}
          accessibilityRole="link">
          <Text style={styles.rowLabel}>Privacy policy</Text>
          <Text style={styles.linkHint}>goodten.app/privacy</Text>
        </Pressable>
        <Pressable
          style={[styles.linkRow, styles.rowBorder]}
          onPress={() => void openExternal(SUPPORT_URL)}
          accessibilityRole="link">
          <Text style={styles.rowLabel}>Support</Text>
          <Text style={styles.linkHint}>goodten.app/support</Text>
        </Pressable>
        <Pressable
          style={styles.linkRow}
          onPress={() => void Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
          accessibilityRole="link">
          <Text style={styles.rowLabel}>Email support</Text>
          <Text style={styles.linkHint}>{SUPPORT_EMAIL}</Text>
        </Pressable>
      </View>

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
  linkRow: {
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
  linkHint: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: palette.leaf,
  },
  delete: {
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
});
