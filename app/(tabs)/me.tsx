import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { LanguagePicker } from '@/components/ui/LanguagePicker';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import { confirmChoice } from '@/lib/confirm';
import { normalizeLanguages } from '@/lib/languages';

const PRIVACY_URL = 'https://goodten.app/privacy';
const SUPPORT_URL = 'https://goodten.app/support';

type Row = { label: string; value: string; lines?: number };

function remainingLabel(availableUntil: string | null, presenceMinutes: number) {
  if (!availableUntil) return `${presenceMinutes} min open`;
  const ms = new Date(availableUntil).getTime() - Date.now();
  if (ms <= 0) return 'Ending';
  const mins = Math.max(1, Math.ceil(ms / 60000));
  return `${mins} min left`;
}

function SettingsBlock({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <>
      <Text style={styles.section}>{title}</Text>
      <View style={styles.card}>
        {rows.map((row, index) => (
          <View
            key={row.label}
            style={[styles.rowItem, index < rows.length - 1 && styles.rowBorder]}>
            <Text style={styles.rowLabel} numberOfLines={1}>
              {row.label}
            </Text>
            <Text style={styles.rowValue} numberOfLines={row.lines ?? 1}>
              {row.value}
            </Text>
          </View>
        ))}
      </View>
    </>
  );
}

function ActionRow({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.actionRow, pressed && !disabled && styles.actionPressed]}>
      <Text style={styles.actionLabel}>{label}</Text>
      <Text style={styles.actionChevron}>›</Text>
    </Pressable>
  );
}

export default function MeScreen() {
  const {
    profile,
    blockedPeerIds,
    hereOpen,
    activeVenueId,
    venues,
    availableUntil,
    presenceMinutes,
    signOut,
    deleteAccount,
    saveProfile,
  } = useApp();
  const [deleting, setDeleting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const activeVenue = venues.find((v) => v.id === activeVenueId);

  const confirmSignOut = async () => {
    const ok = await confirmChoice(
      'Sign out?',
      'You can sign in again on this phone.',
      'Sign out',
    );
    if (!ok) return;
    setSigningOut(true);
    try {
      await signOut();
      router.replace('/onboarding/welcome');
    } catch {
      router.replace('/onboarding/welcome');
    } finally {
      setSigningOut(false);
    }
  };

  const confirmDelete = async () => {
    const ok = await confirmChoice(
      'Delete account?',
      'This removes your sign-in from this phone. It cannot be undone.',
      'Delete',
      true,
    );
    if (!ok) return;
    setDeleting(true);
    try {
      await deleteAccount();
      router.replace('/onboarding/welcome');
    } catch {
      router.replace('/onboarding/welcome');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          title={profile?.firstName ?? 'Me'}
          subtitle={
            profile
              ? `${profile.handle} · ${normalizeLanguages(profile.languages).join(' · ')}`
              : undefined
          }
        />
      }>
      {hereOpen && activeVenue ? (
        <SettingsBlock
          title="This visit"
          rows={[
            { label: 'Here', value: activeVenue.name, lines: 2 },
            { label: 'Open', value: remainingLabel(availableUntil, presenceMinutes) },
          ]}
        />
      ) : null}

      <SettingsBlock
        title="Account"
        rows={[
          { label: 'Initial', value: profile?.handle ?? '—' },
          { label: 'First name', value: profile?.firstName ?? '—' },
          {
            label: 'Topics',
            value: (profile?.willingTopics ?? []).join(' · ') || '—',
            lines: 2,
          },
          ...(profile?.canShare
            ? [{ label: 'Can share', value: profile.canShare, lines: 2 }]
            : []),
          ...(profile?.wantToHear
            ? [{ label: 'Want to hear', value: profile.wantToHear, lines: 2 }]
            : []),
          { label: 'Blocked', value: String(blockedPeerIds.length) },
        ]}
      />

      <Text style={styles.section}>Languages</Text>
      <View style={styles.cardPad}>
        <LanguagePicker
          value={normalizeLanguages(profile?.languages ?? ['English'])}
          onChange={(languages) => {
            if (!profile) return;
            saveProfile({ ...profile, languages });
          }}
        />
      </View>

      <Text style={styles.section}>Settings</Text>
      <View style={styles.card}>
        <ActionRow
          label={signingOut ? 'Signing out…' : 'Sign out'}
          disabled={signingOut}
          onPress={() => void confirmSignOut()}
        />
        <View style={styles.rowBorder} />
        <ActionRow label="Privacy" onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_URL)} />
        <View style={styles.rowBorder} />
        <ActionRow label="Support" onPress={() => void WebBrowser.openBrowserAsync(SUPPORT_URL)} />
      </View>

      <Button
        label={deleting ? 'Deleting…' : 'Delete account'}
        variant="danger"
        disabled={deleting}
        onPress={() => void confirmDelete()}
        style={styles.delete}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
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
  cardPad: {
    backgroundColor: palette.white,
    borderRadius: 16,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: palette.border,
    marginBottom: spacing.md,
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 14,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  rowLabel: {
    width: 112,
    flexShrink: 0,
    fontFamily: fonts.body,
    fontSize: 15,
    color: palette.inkMuted,
  },
  rowValue: {
    flex: 1,
    fontFamily: fonts.bodySemi,
    fontSize: 15,
    lineHeight: 21,
    color: palette.ink,
    textAlign: 'right',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
  },
  actionPressed: {
    opacity: 0.7,
  },
  actionLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 16,
    color: palette.ink,
  },
  actionChevron: {
    fontFamily: fonts.body,
    fontSize: 22,
    lineHeight: 24,
    color: palette.inkMuted,
  },
  delete: {
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
});
