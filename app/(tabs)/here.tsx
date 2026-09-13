import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';

export default function HereScreen() {
  const {
    venues,
    hereOpen,
    activeVenueId,
    adultsHere,
    remainingHere,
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
            subtitle={`${activeVenue.areaLabel} · until ${activeVenue.openUntil}. Showing adults who also opened Here — never precise pins.`}
          />
        </Animated.View>

        <View style={styles.metaRow}>
          <Text style={styles.meta}>{adultsHere.length} adults nearby</Text>
          <Pressable onPress={closeHere}>
            <Text style={styles.link}>Close Here</Text>
          </Pressable>
        </View>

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
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <HeroCopy
        title="You’re already at the park"
        subtitle="Pick the venue you’re standing in. Bench only shows a coarse area label — not your exact spot."
      />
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
          </Pressable>
        ))}
      </View>

      <Button
        label="How Here works"
        variant="ghost"
        onPress={() => setError('Open Here = you’re present now. Invites are for short face-to-face talks only.')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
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
