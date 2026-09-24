import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import { isDemoUnlimited } from '@/lib/entitlements';
import { getForegroundFix } from '@/lib/foregroundLocation';
import { PadSketch } from '@/components/ui/PadSketch';
import {
  isCoverageGap,
  listVenuesForHere,
  ON_PAD_M,
  pinsForSatellite,
  searchVenues,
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
            {adult.handle} · 还有{adult.availabilityMinutes}分钟 · {adult.languages.join('/')}
          </Text>
          <Text style={styles.personLine}>
            <Text style={styles.personLabel}>愿意聊：</Text>
            {adult.willingTopics.join('、')}
          </Text>
          {adult.canShare ? (
            <Text style={styles.personLine}>
              <Text style={styles.personLabel}>可以分享：</Text>
              {adult.canShare}
            </Text>
          ) : null}
          {adult.wantToHear ? (
            <Text style={styles.personLine}>
              <Text style={styles.personLabel}>想听听：</Text>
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
          <Text style={styles.venueType}>
            {VENUE_TYPE_LABEL[venue.venueType] ?? VENUE_TYPE_LABEL.other}
          </Text>
          <Text style={styles.venueName}>{venue.name}</Text>
          <Text style={styles.venueArea}>{venue.areaLabel}</Text>

          <View style={styles.venueMetaRow}>
            {venue.distanceM != null ? (
              <Text style={styles.venueDistance}>{formatDistanceM(venue.distanceM)}</Text>
            ) : null}
            <Text style={styles.venueMeta}>Open until {venue.openUntil}</Text>
            <Text style={[styles.venuePresence, quiet && styles.venuePresenceQuiet]}>
              {quiet ? 'Quiet right now' : `~${venue.adultsPresent} adults may be around`}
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
    remainingHere,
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

  useEffect(() => {
    if (hereOpen) return;
    let cancelled = false;
    (async () => {
      const fix = await getForegroundFix();
      if (cancelled) return;
      if (!fix) {
        setNearby(null);
        setLastFix(null);
        setLocNote(
          isSupabaseConfigured()
            ? 'Location is off — turn it on to see playgrounds near this phone. Search stays in that same nearby pool.'
            : 'Location is off — search a park name in this demo seed. You still confirm I’m here.',
        );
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
          setLocNote(
            `No listed playground at this spot. Closest on file is ${formatDistanceM(nearest)}.`,
          );
        } else {
          setLocNote(
            'Closest pads first. Meters are from this phone. Others never see your coordinates.',
          );
        }
      } else {
        setNearby([]);
        setLocNote('No listed playground at this spot.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hereOpen, rememberVenues]);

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
        ? 'Flagged for review only. This does not list a venue. We check it against satellite / OSM — parent–child play pads only, never a café, sidewalk, or home.'
        : 'Could not send the report. Try again in a moment.',
    );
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
            subtitle={`${VENUE_TYPE_LABEL[activeVenue.venueType]} · ${activeVenue.areaLabel}. Match on what you’re willing to discuss now — not titles.`}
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

        <Text style={styles.stepLabel}>愿意聊 · pick any topics (≥1)</Text>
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
            {showOptional ? 'Hide optional lines' : 'Optional: 可以分享 / 想听听'}
          </Text>
        </Pressable>
        {showOptional ? (
          <View style={styles.optionalBox}>
            <Text style={styles.optionalLabel}>可以分享</Text>
            <TextInput
              value={sessionCanShare}
              onChangeText={setSessionCanShare}
              placeholder="One short perspective (skip OK)"
              placeholderTextColor={palette.inkMuted}
              style={styles.optionalInput}
              maxLength={60}
            />
            <Text style={styles.optionalLabel}>想听听</Text>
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

        <View style={styles.metaRow}>
          <Text style={styles.meta}>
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

        {!canBrowse ? (
          <View style={styles.emptyCard}>
            <StatusBadge label="Almost open" tone="pending" />
            <Text style={styles.emptyTitle}>What are you willing to discuss today?</Text>
            <Text style={styles.emptyBody}>
              We match on present-tense topics — not job titles. One chip is enough.
            </Text>
          </View>
        ) : adultsHere.length === 0 ? (
          <View style={styles.emptyCard}>
            <StatusBadge label="Honest empty" tone="quiet" />
            <Text style={styles.emptyTitle}>Nobody else is open here right now</Text>
            <Text style={styles.emptyBody}>
              GoodTen never invents activity. Stay present if you like — you’ll see adults only when
              they also open Here.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            <Text style={styles.browseHint}>
              Topics are for scanning — tip them on the Invite screen so the talk is pointed once.
            </Text>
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
    <Screen scroll contentStyle={styles.tabPad}>
      <HeroCopy
        title="Confirm your playground"
        subtitle="Listed playgrounds near this phone first. You tap I’m here on a pin or a card. Satellite cannot save an arbitrary GPS point as a venue."
      />

      <Text style={styles.stepLabel}>Which venue are you at?</Text>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search nearby parks"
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
      {locNote ? <Text style={styles.locNote}>{locNote}</Text> : null}
      {coverageGap ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No listed playground here</Text>
          <Text style={styles.emptyBody}>
            Standing here does not add a venue. If a listed pad is within about a kilometre,
            the satellite below only pins that place — tap the pin or the card, not the grass.
          </Text>
          {listedVenues.length > 0 ? (
            <Text style={styles.emptyBody}>Closest on file is below, with meters from this phone.</Text>
          ) : null}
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
            ? 'No listed playground matches that name near this phone.'
            : 'Turn on location to search parks near you — not a national list.'}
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
                ? 'Confirm: this is a children’s play pad, not a café or sidewalk'
                : 'This tot-lot is missing from our list'}
          </Text>
        </Pressable>
      ) : null}
      {offerMissingReport && reportArmed && !reporting ? (
        <Text style={styles.missingBody}>
          This only flags the block for review. Homes, sidewalks, and cafés are not GoodTen
          places. Other people never see these coordinates.
        </Text>
      ) : null}
      {missingNote ? <Text style={styles.missingBody}>{missingNote}</Text> : null}

      <Button
        label="How Here works"
        variant="ghost"
        onPress={() =>
          setError(
            'Tap a playground card → set duration → pick ≥1 topic → invite nearby adults for ~10-minute face-to-face talks.',
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabPad: {
    paddingBottom: 96,
  },
  topBadge: {
    marginBottom: spacing.sm,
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
    fontSize: 22,
    lineHeight: 28,
    color: palette.ink,
  },
  venueArea: {
    fontFamily: fonts.body,
    fontSize: 14,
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
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    marginTop: spacing.sm,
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
