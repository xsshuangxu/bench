import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import { getForegroundFix } from '@/lib/foregroundLocation';
import { PadSketch } from '@/components/ui/PadSketch';
import {
  isCoverageGap,
  listVenuesForHere,
  ON_PAD_M,
  pinsForSatellite,
  searchVenues,
  shouldLoadHereNearby,
  shouldOfferMissingPlayReport,
  shouldShowSatelliteMap,
} from '@/lib/hereVenueList';
import { loadHereSatelliteMap } from '@/lib/loadHereSatelliteMap';
import { hasNativeAppleMaps } from '@/lib/nativeMaps';
import { formatDistanceM } from '@/lib/venueLocator';
import { padsForSketch } from '@/lib/venueSketch';
import { overlapTopics } from '@/lib/mockData';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  loadNearbyVenuePins,
  loadNearbyVenues,
  mergeVenuePins,
  reportMissingPlay,
  searchNearbyVenues,
} from '@/lib/venues';
import { isFeatureEnabled } from '@/src/config/featureFlags';

const SatelliteMap = hasNativeAppleMaps() ? loadHereSatelliteMap() : null;
import type { AdultProfile, PresenceMinutes, Venue } from '@/types/bench';
import { VENUE_TYPE_LABEL, WILLING_TOPIC_CHIPS } from '@/types/bench';

const PRESENCE_OPTIONS: PresenceMinutes[] = [15, 30, 60];

function remainingLabel(availableUntil: string | null, presenceMinutes: number) {
  if (!availableUntil) return `${presenceMinutes} min open`;
  const ms = new Date(availableUntil).getTime() - Date.now();
  if (ms <= 0) return 'Ending';
  const mins = Math.max(1, Math.ceil(ms / 60000));
  return `Available ${mins} min`;
}

/** Here list is browse-only — tip selection lives on Invite to avoid double work. */
function Layer2Card({
  adult,
  myTopics,
  index,
}: {
  adult: AdultProfile;
  myTopics: string[];
  index: number;
}) {
  const overlap = overlapTopics(myTopics, adult.willingTopics);

  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 6) * 40).duration(280)}>
      <Pressable
        style={({ pressed }) => [styles.person, pressed && styles.personPressed]}
        onPress={() => router.push(`/invite/${adult.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`Invite ${adult.handle}`}>
        <View style={styles.personBody}>
          <Text style={styles.personMeta}>
            {adult.handle} · {adult.availabilityMinutes} min left · {adult.languages.join(' / ')}
          </Text>
          <Text style={styles.personLine}>
            <Text style={styles.personLabel}>Topics: </Text>
            {adult.willingTopics.join(' · ')}
          </Text>
          {adult.canShare ? (
            <Text style={styles.personLine}>
              <Text style={styles.personLabel}>Can share: </Text>
              {adult.canShare}
            </Text>
          ) : null}
          {adult.wantToHear ? (
            <Text style={styles.personLine}>
              <Text style={styles.personLabel}>Want to hear: </Text>
              {adult.wantToHear}
            </Text>
          ) : null}
          {overlap.length > 0 ? (
            <Text style={styles.overlap}>Overlap · {overlap.join(' · ')}</Text>
          ) : null}
          {adult.identityChecked ? (
            <Text style={styles.checked}>✓ Identity checked</Text>
          ) : null}
        </View>
        <Text style={styles.chev}>Invite</Text>
      </Pressable>
    </Animated.View>
  );
}

function VenueCard({
  venue,
  onConfirm,
}: {
  venue: Venue;
  onConfirm: (venueId: string) => void;
}) {
  const quiet = venue.adultsPresent === 0;

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Confirm ${venue.name}`}
        onPress={() => onConfirm(venue.id)}
        style={({ pressed }) => [styles.venue, pressed && styles.venuePressed]}>
        <View style={styles.venueAccent} />
        <View style={styles.venueBody}>
          <Text style={styles.venueType} numberOfLines={1}>
            {VENUE_TYPE_LABEL[venue.venueType] ?? VENUE_TYPE_LABEL.other}
          </Text>
          <Text style={styles.venueName} numberOfLines={2}>
            {venue.name}
          </Text>
          <Text style={styles.venueArea} numberOfLines={1}>
            {venue.areaLabel}
          </Text>

          <View style={styles.venueMetaRow}>
            {venue.distanceM != null ? (
              <Text style={styles.venueDistance}>{formatDistanceM(venue.distanceM)}</Text>
            ) : null}
            <Text style={[styles.venuePresence, quiet && styles.venuePresenceQuiet]}>
              {quiet ? 'Quiet right now' : `${venue.adultsPresent} open nearby`}
            </Text>
          </View>

          <View style={styles.venueAction}>
            <Text style={styles.venueActionLabel}>I’m here</Text>
            <Text style={styles.venueActionHint}>Tap to continue</Text>
          </View>
        </View>
      </Pressable>
    </View>
  );
}

export default function HereScreen() {
  const {
    venues,
    hereOpen,
    activeVenueId,
    adultsHere,
    presenceMinutes,
    availableUntil,
    sessionTopics,
    sessionCanShare,
    sessionWantToHear,
    setPresenceMinutes,
    setSessionTopics,
    setSessionCanShare,
    setSessionWantToHear,
    openHere,
    closeHere,
    rememberVenues,
  } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [missingNote, setMissingNote] = useState<string | null>(null);
  const [showOptional, setShowOptional] = useState(false);
  const [customDraft, setCustomDraft] = useState('');
  const [nearby, setNearby] = useState<Venue[] | null>(null);
  const [searchHits, setSearchHits] = useState<Venue[] | null>(null);
  const [locNote, setLocNote] = useState<string | null>(null);
  const [lastFix, setLastFix] = useState<{ lat: number; lon: number } | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reportArmed, setReportArmed] = useState(false);

  const activeVenue = venues.find((v) => v.id === activeVenueId);
  const canBrowse = sessionTopics.length >= 1;
  const presetTopics = useMemo(() => new Set<string>(WILLING_TOPIC_CHIPS), []);
  const customTopicChips = useMemo(
    () => sessionTopics.filter((t) => !presetTopics.has(t)),
    [sessionTopics, presetTopics],
  );

  const listedVenues = useMemo(
    () =>
      listVenuesForHere({
        nearby,
        searchHits,
        query,
      }),
    [nearby, searchHits, query],
  );

  const sketchPads = useMemo(() => padsForSketch(listedVenues), [listedVenues]);
  const coverageGap = isCoverageGap(nearby) && query.trim().length < 2;
  const offerMissingReport = shouldOfferMissingPlayReport({
    nearby,
    query,
  });
  const satellitePins = useMemo(() => pinsForSatellite(listedVenues), [listedVenues]);
  const showSatellite = shouldShowSatelliteMap({
    enabled: isFeatureEnabled('here_satellite_map_enabled'),
    native: Boolean(SatelliteMap),
    pins: satellitePins,
  });

  const needsNearby = shouldLoadHereNearby({
    hereOpen,
    activeVenueId,
    venueIds: venues.map((venue) => venue.id),
  });

  useEffect(() => {
    if (hereOpen && needsNearby) {
      closeHere();
    }
  }, [hereOpen, needsNearby, closeHere]);

  useEffect(() => {
    if (!needsNearby) return;
    let cancelled = false;
    (async () => {
      try {
        const fix = await getForegroundFix();
        if (cancelled) return;
        if (!fix) {
          setNearby(null);
          setLastFix(null);
          setLocNote('Turn on location to see nearby playgrounds.');
          return;
        }
        setLastFix(fix);
        const rows = await loadNearbyVenues(fix.lat, fix.lon);
        const pins = await loadNearbyVenuePins(fix.lat, fix.lon);
        if (cancelled) return;
        if (rows.length) {
          const merged = mergeVenuePins(rows, pins);
          setNearby(merged);
          rememberVenues(merged);
          const nearest = rows[0]?.distanceM;
          if (typeof nearest === 'number' && nearest > ON_PAD_M) {
            setLocNote(`Closest listed playground is ${formatDistanceM(nearest)} away.`);
          } else {
            setLocNote(null);
          }
        } else {
          setNearby([]);
          setLocNote('No listed playground at this spot.');
        }
      } catch {
        if (!cancelled) {
          setNearby(null);
          setLocNote('Could not load nearby playgrounds. Pull back to Here and try again.');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [needsNearby, rememberVenues]);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setSearchHits(null);
      return;
    }
    if (q.length < 2) {
      setSearchHits([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (lastFix && isSupabaseConfigured()) {
        const rows = await searchNearbyVenues(lastFix.lat, lastFix.lon, q);
        const pins = await loadNearbyVenuePins(lastFix.lat, lastFix.lon);
        if (cancelled) return;
        const merged = mergeVenuePins(rows, pins);
        setSearchHits(merged);
        rememberVenues(merged);
        return;
      }
      if (!isSupabaseConfigured()) {
        const local = searchVenues(venues, q);
        if (!cancelled) setSearchHits(local);
        return;
      }
      if (!cancelled) setSearchHits([]);
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, lastFix, venues, rememberVenues]);

  useEffect(() => {
    if (!offerMissingReport) setReportArmed(false);
  }, [offerMissingReport]);

  const toggleTopic = (topic: string) => {
    setSessionTopics(
      sessionTopics.includes(topic)
        ? sessionTopics.filter((t) => t !== topic)
        : [...sessionTopics, topic],
    );
  };

  const addCustomTopic = () => {
    const next = customDraft.trim().replace(/\s+/g, ' ');
    if (!next) return;
    const capped = next.slice(0, 40);
    const presetHit = WILLING_TOPIC_CHIPS.find(
      (t) => t.toLowerCase() === capped.toLowerCase(),
    );
    if (presetHit) {
      if (!sessionTopics.includes(presetHit)) {
        setSessionTopics([...sessionTopics, presetHit]);
      }
    } else if (!sessionTopics.some((t) => t.toLowerCase() === capped.toLowerCase())) {
      setSessionTopics([...sessionTopics, capped]);
    }
    setCustomDraft('');
  };

  const confirmVenue = (venueId: string) => {
    setMissingNote(null);
    setReportArmed(false);
    const hit =
      listedVenues.find((v) => v.id === venueId) ??
      nearby?.find((v) => v.id === venueId) ??
      venues.find((v) => v.id === venueId);
    if (hit) rememberVenues([hit]);
    const result = openHere(venueId);
    if (!result.ok) {
      setError(result.reason ?? 'Unable to open Here');
      return;
    }
    setError(null);
  };

  const handleChangeVenue = () => {
    setError(null);
    setMissingNote(null);
    closeHere();
  };

  const submitMissingPlay = async () => {
    if (reporting || !offerMissingReport) return;
    if (!reportArmed) {
      setReportArmed(true);
      return;
    }
    setReporting(true);
    const fix = lastFix ?? (await getForegroundFix());
    if (!fix) {
      setMissingNote('Turn on location once so we can mark this spot for review. We still will not publish a name until it is checked.');
      setReporting(false);
      return;
    }
    const ok = await reportMissingPlay(fix.lat, fix.lon);
    setReporting(false);
    setReportArmed(false);
    setMissingNote(
      ok
        ? 'Report sent.'
        : 'Could not send the report. Try again in a moment.',
    );
  };

  if (hereOpen && activeVenue) {
    return (
      <Screen
        scroll
        contentStyle={styles.tabPad}
        header={
          <Animated.View entering={FadeIn.duration(400)}>
            <ScreenHeader
              title={activeVenue.name}
              subtitle={`${VENUE_TYPE_LABEL[activeVenue.venueType]} · ${activeVenue.areaLabel}`}
              trailing={
                <StatusBadge label={remainingLabel(availableUntil, presenceMinutes)} tone="active" />
              }
            />
            <View style={styles.stickyMeta}>
              <Text style={styles.meta} numberOfLines={1}>
                {!canBrowse
                  ? 'Set a topic to browse'
                  : adultsHere.length === 0
                    ? 'Quiet venue'
                    : `${adultsHere.length} adults open nearby`}
              </Text>
              <Pressable onPress={handleChangeVenue}>
                <Text style={styles.link}>Change venue</Text>
              </Pressable>
            </View>
          </Animated.View>
        }>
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

        <Text style={styles.stepLabel}>Topics · pick at least one</Text>
        <View style={styles.topicWrap}>
          {[...WILLING_TOPIC_CHIPS, ...customTopicChips].map((topic) => {
            const on = sessionTopics.includes(topic);
            return (
              <Pressable
                key={topic}
                onPress={() => toggleTopic(topic)}
                style={[styles.topicChip, on && styles.topicChipOn]}>
                <Text style={[styles.topicChipText, on && styles.topicChipTextOn]}>{topic}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.customRow}>
          <TextInput
            value={customDraft}
            onChangeText={setCustomDraft}
            placeholder="Add your own topic"
            placeholderTextColor={palette.inkMuted}
            style={styles.customInput}
            maxLength={40}
            returnKeyType="done"
            onSubmitEditing={addCustomTopic}
          />
          <Pressable
            onPress={addCustomTopic}
            disabled={!customDraft.trim()}
            style={[styles.customAdd, !customDraft.trim() && styles.customAddDisabled]}>
            <Text style={styles.customAddText}>Add</Text>
          </Pressable>
        </View>
        {!canBrowse ? (
          <Text style={styles.topicHint}>Nearby adults appear after you pick a topic.</Text>
        ) : null}

        <Pressable onPress={() => setShowOptional((v) => !v)}>
          <Text style={styles.optionalToggle}>
            {showOptional ? 'Hide optional lines' : 'Optional: Can share / Want to hear'}
          </Text>
        </Pressable>
        {showOptional ? (
          <View style={styles.optionalBox}>
            <Text style={styles.optionalLabel}>Can share</Text>
            <TextInput
              value={sessionCanShare}
              onChangeText={setSessionCanShare}
              placeholder="One short perspective (skip OK)"
              placeholderTextColor={palette.inkMuted}
              style={styles.optionalInput}
              maxLength={60}
            />
            <Text style={styles.optionalLabel}>Want to hear</Text>
            <TextInput
              value={sessionWantToHear}
              onChangeText={setSessionWantToHear}
              placeholder="What you hope to hear (skip OK)"
              placeholderTextColor={palette.inkMuted}
              style={styles.optionalInput}
              maxLength={60}
            />
          </View>
        ) : null}

        {!canBrowse ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Pick at least one topic</Text>
            <Text style={styles.emptyBody}>Then you can see who else is open here.</Text>
          </View>
        ) : adultsHere.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Nobody else is open here right now</Text>
            <Text style={styles.emptyBody}>You’ll see someone when they also open Here.</Text>
          </View>
        ) : (
          <View style={styles.list}>
            <Text style={styles.browseHint}>Tap someone to invite.</Text>
            {adultsHere.map((adult, index) => (
              <Layer2Card
                key={adult.id}
                adult={adult}
                myTopics={sessionTopics}
                index={index}
              />
            ))}
          </View>
        )}
      </Screen>
    );
  }

  return (
    <Screen
      scroll
      contentStyle={styles.tabPad}
      header={
        <>
          <ScreenHeader title="Nearby playgrounds" subtitle="Tap the one you’re at." />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search nearby parks"
            placeholderTextColor={palette.inkMuted}
            style={styles.search}
            autoCorrect={false}
            autoCapitalize="none"
          />
        </>
      }>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {locNote ? <Text style={styles.locNote}>{locNote}</Text> : null}
      {nearby === null && !locNote ? (
        <Text style={styles.locNote}>Finding nearby playgrounds…</Text>
      ) : null}
      {coverageGap && listedVenues.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No listed playground here</Text>
        </View>
      ) : null}
      {showSatellite && SatelliteMap && lastFix ? (
        <SatelliteMap
          pins={satellitePins}
          userLat={lastFix.lat}
          userLon={lastFix.lon}
          onConfirm={confirmVenue}
        />
      ) : sketchPads.length > 0 ? (
        <PadSketch pads={sketchPads} />
      ) : null}
      {query.trim().length >= 2 && searchHits?.length === 0 ? (
        <Text style={styles.locNote}>
          {lastFix || !isSupabaseConfigured()
            ? 'No nearby playground matches that name.'
            : 'Turn on location to search nearby parks.'}
        </Text>
      ) : null}

      <View style={styles.list}>
        {listedVenues.map((venue) => (
          <VenueCard key={venue.id} venue={venue} onConfirm={confirmVenue} />
        ))}
      </View>

      {offerMissingReport ? (
        <Pressable onPress={submitMissingPlay} disabled={reporting} accessibilityRole="button">
          <Text style={styles.missingLink}>
            {reporting
              ? 'Sending…'
              : reportArmed
                ? 'Confirm report'
                : 'This playground is missing'}
          </Text>
        </Pressable>
      ) : null}
      {offerMissingReport && reportArmed && !reporting ? (
        <Text style={styles.missingBody}>
          This sends a report. It does not add a place.
        </Text>
      ) : null}
      {missingNote ? <Text style={styles.missingBody}>{missingNote}</Text> : null}

    </Screen>
  );
}

const styles = StyleSheet.create({
  tabPad: {
    paddingBottom: 96,
  },
  stickyMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 4,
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
  topicWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.sm,
  },
  topicChip: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.white,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  topicChipOn: {
    backgroundColor: palette.leaf,
    borderColor: palette.leaf,
  },
  topicChipText: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.ink,
  },
  topicChipTextOn: {
    color: palette.white,
  },
  topicHint: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: palette.inkMuted,
    marginBottom: spacing.sm,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: spacing.sm,
  },
  customInput: {
    flex: 1,
    backgroundColor: palette.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontFamily: fonts.body,
    fontSize: 15,
    color: palette.ink,
  },
  customAdd: {
    borderRadius: 10,
    backgroundColor: palette.leaf,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  customAddDisabled: {
    opacity: 0.4,
  },
  customAddText: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: palette.white,
  },
  optionalToggle: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.leaf,
    marginBottom: spacing.sm,
  },
  optionalBox: {
    gap: 6,
    marginBottom: spacing.md,
  },
  optionalLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: palette.inkMuted,
  },
  optionalInput: {
    backgroundColor: palette.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontFamily: fonts.body,
    fontSize: 15,
    color: palette.ink,
  },
  search: {
    backgroundColor: palette.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    fontFamily: fonts.body,
    fontSize: 16,
    color: palette.ink,
  },
  quota: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: palette.leafDeep,
    marginBottom: spacing.md,
  },
  locNote: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: palette.inkMuted,
    marginBottom: spacing.sm,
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
    flexDirection: 'row',
    backgroundColor: palette.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: palette.border,
    overflow: 'hidden',
    shadowColor: palette.ink,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  venuePressed: {
    backgroundColor: palette.mist,
    borderColor: palette.leaf,
    transform: [{ scale: 0.985 }],
  },
  venueAccent: {
    width: 6,
    backgroundColor: palette.wood,
  },
  venueBody: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: 4,
  },
  venueType: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: palette.wood,
  },
  venueName: {
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 25,
    color: palette.ink,
  },
  venueArea: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: palette.inkMuted,
    marginBottom: 4,
  },
  venueDistance: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    color: palette.leafDeep,
  },
  venueMetaRow: {
    gap: 2,
    marginBottom: spacing.sm,
  },
  venueMeta: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.moss,
  },
  venuePresence: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: palette.inkMuted,
  },
  venuePresenceQuiet: {
    color: palette.inkMuted,
    fontStyle: 'italic',
  },
  venueAction: {
    marginTop: spacing.xs,
    marginHorizontal: -spacing.md,
    marginBottom: -spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    backgroundColor: palette.mistDeep,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: palette.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  venueActionLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: palette.leafDeep,
  },
  venueActionHint: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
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
  meta: {
    fontFamily: fonts.bodySemi,
    color: palette.inkMuted,
  },
  link: {
    fontFamily: fonts.bodyBold,
    color: palette.leafDeep,
  },
  person: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    backgroundColor: palette.white,
    borderRadius: 16,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: palette.border,
  },
  personPressed: {
    backgroundColor: palette.mist,
    borderColor: palette.leaf,
  },
  personBody: {
    flex: 1,
    gap: 4,
  },
  personMeta: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: palette.ink,
  },
  personLine: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: palette.ink,
  },
  personLabel: {
    fontFamily: fonts.bodySemi,
    color: palette.inkMuted,
  },
  browseHint: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: palette.inkMuted,
    marginBottom: 4,
  },
  overlap: {
    marginTop: 2,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: palette.leafDeep,
  },
  checked: {
    marginTop: 2,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: palette.moss,
  },
  chev: {
    fontFamily: fonts.bodyBold,
    color: palette.leaf,
    fontSize: 13,
    marginTop: 2,
  },
});
