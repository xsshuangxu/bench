import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import { isDemoUnlimited } from '@/lib/entitlements';
import type { PresenceMinutes } from '@/types/bench';
import { VENUE_TYPE_LABEL } from '@/types/bench';

const PRESENCE_OPTIONS: PresenceMinutes[] = [15, 30, 60];

function remainingLabel(availableUntil: string | null, presenceMinutes: number) {
  if (!availableUntil) return `${presenceMinutes} min open`;
  const ms = new Date(availableUntil).getTime() - Date.now();
  if (ms <= 0) return 'Ending';
  const mins = Math.max(1, Math.ceil(ms / 60000));
  return `Available ${mins} min`;
}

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
  const [query, setQuery] = useState('');
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);
  const [missingNote, setMissingNote] = useState<string | null>(null);

  const activeVenue = venues.find((v) => v.id === activeVenueId);
  const selectedVenue = venues.find((v) => v.id === selectedVenueId);

  const filteredVenues = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return venues;
    return venues.filter((v) => {
      const hay = `${v.name} ${v.areaLabel} ${VENUE_TYPE_LABEL[v.venueType]}`.toLowerCase();
      return hay.includes(q);
    });
  }, [venues, query]);

  const confirmVenue = (venueId: string) => {
    setSelectedVenueId(venueId);
    setMissingNote(null);
    const result = openHere(venueId);
    if (!result.ok) {
      setError(result.reason ?? 'Unable to open Here');
      return;
    }
    setError(null);
  };

  if (hereOpen && activeVenue) {
    return (
      <Screen scroll contentStyle={styles.tabPad}>
        <Animated.View entering={FadeIn.duration(400)}>
          <StatusBadge
            label={remainingLabel(availableUntil, presenceMinutes)}
            tone="active"
            style={styles.topBadge}
          />
          <HeroCopy
            title={activeVenue.name}
            subtitle={`${VENUE_TYPE_LABEL[activeVenue.venueType]} · ${activeVenue.areaLabel}. Adults open nearby — never precise pins.`}
          />
        </Animated.View>

        <Text style={styles.stepLabel}>How long are you open?</Text>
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
          <Text style={styles.availabilityHint}>
            Change the duration above anytime. Presence ends automatically, or close early below.
          </Text>
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.meta}>
            {adultsHere.length === 0
              ? 'Quiet venue'
              : `${adultsHere.length} adults open nearby`}
          </Text>
          <Pressable onPress={closeHere}>
            <Text style={styles.link}>Change venue</Text>
          </Pressable>
        </View>

        {adultsHere.length === 0 ? (
          <View style={styles.emptyCard}>
            <StatusBadge label="Honest empty" tone="quiet" />
            <Text style={styles.emptyTitle}>Nobody else is open here right now</Text>
            <Text style={styles.emptyBody}>
              Bench never invents activity. Stay present if you like — you’ll see adults only when
              they also open Here.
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
    <View style={styles.shell}>
      <Screen scroll contentStyle={styles.pickPad}>
        <HeroCopy
          title="Confirm your playground"
          subtitle="Tap a venue to confirm you’re there. Next you’ll set how long you’re open and see people nearby."
        />

        <Text style={styles.stepLabel}>Which venue are you at?</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Try a park name or area"
          placeholderTextColor={palette.inkMuted}
          style={styles.search}
          autoCorrect={false}
          autoCapitalize="none"
        />

        <Text style={styles.quota}>
          {isDemoUnlimited()
            ? 'Demo mode · unlimited Here opens'
            : `${remainingHere} free Here opens left today`}
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.list}>
          {filteredVenues.map((venue) => {
            const selected = selectedVenueId === venue.id;
            return (
              <Pressable
                key={venue.id}
                accessibilityRole="button"
                accessibilityLabel={`Confirm ${venue.name}`}
                style={[styles.venue, selected && styles.venueSelected]}
                onPress={() => confirmVenue(venue.id)}>
                <View style={styles.venueHeader}>
                  <Text style={styles.venueName}>{venue.name}</Text>
                  <StatusBadge label={selected ? 'Confirming…' : 'Select'} tone="active" />
                </View>
                <Text style={styles.venueArea}>
                  {VENUE_TYPE_LABEL[venue.venueType]} · {venue.areaLabel}
                </Text>
                <Text style={styles.venueMeta}>
                  Open until {venue.openUntil}
                  {venue.adultsPresent === 0
                    ? ' · quiet right now'
                    : ` · ~${venue.adultsPresent} adults may be around`}
                </Text>
                <Text style={styles.venueCta}>I’m here · continue</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() =>
            setMissingNote(
              'Thanks — missing play venues can be reported for review. No café hangouts; parent–child play places only.',
            )
          }>
          <Text style={styles.missingLink}>Venue not listed? Report a missing play spot</Text>
        </Pressable>
        {missingNote ? <Text style={styles.missingBody}>{missingNote}</Text> : null}

        <Button
          label="How Here works"
          variant="ghost"
          onPress={() =>
            setError(
              'Tap a playground card to confirm. Then set how long you’re open and invite nearby adults for ~10-minute face-to-face talks.',
            )
          }
        />
      </Screen>

      {selectedVenue ? (
        <View style={styles.stickyBar} pointerEvents="box-none">
          <Button
            label={`Confirm ${selectedVenue.name}`}
            onPress={() => confirmVenue(selectedVenue.id)}
            style={styles.stickyButton}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
  },
  tabPad: {
    paddingBottom: 96,
  },
  pickPad: {
    paddingBottom: 120,
  },
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 64,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: 'rgba(247, 251, 248, 0.96)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
  },
  stickyButton: {
    marginTop: spacing.sm,
  },
  topBadge: {
    marginBottom: spacing.sm,
  },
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
  stepLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.inkMuted,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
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
  search: {
    backgroundColor: palette.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontFamily: fonts.body,
    fontSize: 16,
    color: palette.ink,
    marginBottom: spacing.md,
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
  venueSelected: {
    borderColor: palette.leaf,
    backgroundColor: palette.mist,
  },
  venueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  venueName: {
    flex: 1,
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
  venueCta: {
    marginTop: spacing.sm,
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: palette.leaf,
  },
  missingLink: {
    marginTop: spacing.md,
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: palette.leaf,
  },
  missingBody: {
    marginTop: spacing.sm,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: palette.inkMuted,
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
