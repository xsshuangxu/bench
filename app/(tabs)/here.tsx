import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import type { PresenceMinutes } from '@/types/bench';

const PRESENCE_OPTIONS: PresenceMinutes[] = [15, 30, 60];

export default function HereScreen() {
  const {
    venues,
    hereOpen,
    activeVenueId,
    adultsHere,
    remainingHere,
    presenceMinutes,
    availableUntil,
    setPresenceMinutes,
    openHere,
    closeHere,
  } = useApp();
  const [error, setError] = useState<string | null>(null);
  const activeVenue = venues.find((v) => v.id === activeVenueId);

  if (hereOpen && activeVenue) {
    return (
      <Screen scroll>
        <Animated.View entering={FadeIn.duration(400)}>
          <HeroCopy
            title={`Open at ${activeVenue.name}`}
            subtitle={`${activeVenue.areaLabel} · park open until ${activeVenue.openUntil}. Adults only — never precise pins.`}
          />
        </Animated.View>

        <View style={styles.availabilityCard}>
          <Text style={styles.availabilityLabel}>You’re open until</Text>
          <Text style={styles.availabilityTime}>
            {availableUntil
              ? new Date(availableUntil).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : `${presenceMinutes} min`}
          </Text>
          <Text style={styles.availabilityHint}>Presence ends automatically. You can close early anytime.</Text>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.meta}>{adultsHere.length} adults nearby</Text>
          <Pressable onPress={closeHere}>
            <Text style={styles.link}>Close Here</Text>
          </Pressable>
        </View>

        {adultsHere.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Nobody else is open here right now</Text>
            <Text style={styles.emptyBody}>
              Bench never invents activity. Stay present if you like — you’ll see adults only when they also open Here.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {adultsHere.map((adult, index) => (
              <Animated.View
                key={adult.id}
                entering={FadeInDown.delay(80 * index).duration(350)}>
                <Pressable
                  style={styles.person}
                  onPress={() => router.push(`/invite/${adult.id}`)}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{adult.displayName.slice(0, 1)}</Text>
                  </View>
                  <View style={styles.personBody}>
                    <Text style={styles.personName}>{adult.displayName}</Text>
                    <Text style={styles.personHeadline}>{adult.headline}</Text>
                    <Text style={styles.personTopics}>
                      {adult.topics.join(' · ')} · ~{adult.availabilityMinutes} min
                    </Text>
                  </View>
                  <Text style={styles.chev}>Invite</Text>
                </Pressable>
              </Animated.View>
            ))}
          </View>
        )}
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <HeroCopy
        title="You’re already at the park"
        subtitle="Confirm the venue you’re standing in, set how long you’re open, then activate. Bench never shows exact coordinates."
      />

      <Text style={styles.label}>Availability</Text>
      <View style={styles.presenceRow}>
        {PRESENCE_OPTIONS.map((mins) => (
          <Pressable
            key={mins}
            onPress={() => setPresenceMinutes(mins)}
            style={[styles.presenceChip, presenceMinutes === mins && styles.presenceChipOn]}>
            <Text
              style={[
                styles.presenceText,
                presenceMinutes === mins && styles.presenceTextOn,
              ]}>
              {mins} min
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.quota}>{remainingHere} free Here opens left today</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.list}>
        {venues.map((venue) => (
          <Pressable
            key={venue.id}
            style={styles.venue}
            onPress={() => {
              const result = openHere(venue.id);
              if (!result.ok) setError(result.reason ?? 'Unable to open Here');
              else setError(null);
            }}>
            <Text style={styles.venueName}>{venue.name}</Text>
            <Text style={styles.venueArea}>{venue.areaLabel}</Text>
            <Text style={styles.venueMeta}>
              Open until {venue.openUntil} · ~{venue.adultsPresent} adults present
            </Text>
            <Text style={styles.openCta}>Open to a business conversation</Text>
          </Pressable>
        ))}
      </View>

      <Button
        label="How Here works"
        variant="ghost"
        onPress={() =>
          setError('Open Here = you’re present now. Invites are for ~10-minute face-to-face talks only.')
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  availabilityCard: {
    backgroundColor: palette.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    gap: 4,
  },
  availabilityLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: palette.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  availabilityTime: {
    fontFamily: fonts.display,
    fontSize: 32,
    color: palette.leafDeep,
  },
  availabilityHint: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: palette.inkMuted,
  },
  emptyCard: {
    backgroundColor: palette.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: palette.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  emptyTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 17,
    color: palette.ink,
  },
  emptyBody: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    color: palette.inkMuted,
  },
  label: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.inkMuted,
    marginBottom: spacing.sm,
  },
  presenceRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.md,
  },
  presenceChip: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.white,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  presenceChipOn: {
    backgroundColor: palette.leaf,
    borderColor: palette.leaf,
  },
  presenceText: {
    fontFamily: fonts.bodySemi,
    color: palette.ink,
  },
  presenceTextOn: {
    color: palette.white,
  },
  quota: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: palette.leafDeep,
    marginBottom: spacing.md,
  },
  error: {
    fontFamily: fonts.body,
    color: palette.danger,
    marginBottom: spacing.sm,
  },
  list: {
    gap: spacing.md,
  },
  venue: {
    backgroundColor: palette.white,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: palette.border,
    gap: 4,
  },
  venueName: {
    fontFamily: fonts.bodyBold,
    fontSize: 18,
    color: palette.ink,
  },
  venueArea: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: palette.inkMuted,
  },
  venueMeta: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.moss,
    marginTop: 6,
  },
  openCta: {
    marginTop: spacing.sm,
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: palette.leaf,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  meta: {
    fontFamily: fonts.bodySemi,
    color: palette.inkMuted,
  },
  link: {
    fontFamily: fonts.bodyBold,
    color: palette.leaf,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: palette.white,
    borderRadius: 16,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: palette.border,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: palette.mistDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fonts.display,
    fontSize: 20,
    color: palette.leafDeep,
  },
  personBody: {
    flex: 1,
    gap: 2,
  },
  personName: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    color: palette.ink,
  },
  personHeadline: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: palette.inkMuted,
  },
  personTopics: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: palette.moss,
    marginTop: 2,
  },
  chev: {
    fontFamily: fonts.bodyBold,
    color: palette.leaf,
    fontSize: 13,
  },
});
