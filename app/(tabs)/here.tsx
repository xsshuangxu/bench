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
import { overlapTopics } from '@/lib/mockData';
import type { AdultProfile, PresenceMinutes, TopicSignal, Venue } from '@/types/bench';
import {
  formatTopicSignal,
  topicSignalKey,
  VENUE_TYPE_LABEL,
  WILLING_TOPIC_CHIPS,
} from '@/types/bench';

const PRESENCE_OPTIONS: PresenceMinutes[] = [15, 30, 60];

function remainingLabel(availableUntil: string | null, presenceMinutes: number) {
  if (!availableUntil) return `${presenceMinutes} min open`;
  const ms = new Date(availableUntil).getTime() - Date.now();
  if (ms <= 0) return 'Ending';
  const mins = Math.max(1, Math.ceil(ms / 60000));
  return `Available ${mins} min`;
}

function Layer2Card({
  adult,
  myTopics,
  selectedSignals,
  onToggleSignal,
  index,
}: {
  adult: AdultProfile;
  myTopics: string[];
  selectedSignals: TopicSignal[];
  onToggleSignal: (signal: TopicSignal) => void;
  index: number;
}) {
  const overlap = overlapTopics(myTopics, adult.willingTopics);
  const selectedKeys = new Set(selectedSignals.map(topicSignalKey));

  return (
    <Animated.View entering={FadeInDown.delay(80 * index).duration(350)}>
      <View style={styles.person}>
        <View style={styles.personBody}>
          <Text style={styles.personMeta}>
            {adult.handle} · 还有{adult.availabilityMinutes}分钟 · {adult.languages.join('/')}
          </Text>

          <Text style={styles.personLabel}>愿意聊 · tap to tip them</Text>
          <View style={styles.signalWrap}>
            {adult.willingTopics.map((label) => {
              const signal: TopicSignal = { kind: 'willing', label };
              const on = selectedKeys.has(topicSignalKey(signal));
              return (
                <Pressable
                  key={`w-${label}`}
                  onPress={() => onToggleSignal(signal)}
                  style={[styles.signalChip, on && styles.signalChipOn]}>
                  <Text style={[styles.signalChipText, on && styles.signalChipTextOn]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {adult.canShare ? (
            <>
              <Text style={[styles.personLabel, styles.signalLabelSpaced]}>
                可以分享 · tap to tip them
              </Text>
              <View style={styles.signalWrap}>
                {(() => {
                  const signal: TopicSignal = { kind: 'canShare', label: adult.canShare! };
                  const on = selectedKeys.has(topicSignalKey(signal));
                  return (
                    <Pressable
                      onPress={() => onToggleSignal(signal)}
                      style={[styles.signalChip, on && styles.signalChipOn]}>
                      <Text style={[styles.signalChipText, on && styles.signalChipTextOn]}>
                        {adult.canShare}
                      </Text>
                    </Pressable>
                  );
                })()}
              </View>
            </>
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
          {selectedSignals.length > 0 ? (
            <Text style={styles.tipped}>
              Tipped · {selectedSignals.map(formatTopicSignal).join(' · ')}
            </Text>
          ) : null}
          {adult.identityChecked ? (
            <Text style={styles.checked}>✓ Identity checked</Text>
          ) : null}
        </View>
        <Pressable
          onPress={() => router.push(`/invite/${adult.id}`)}
          style={styles.inviteBtn}
          accessibilityRole="button"
          accessibilityLabel={`Invite ${adult.handle}`}>
          <Text style={styles.chev}>Invite</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

function VenueCard({
  venue,
  index,
  onConfirm,
}: {
  venue: Venue;
  index: number;
  onConfirm: (venueId: string) => void;
}) {
  const quiet = venue.adultsPresent === 0;

  return (
    <Animated.View entering={FadeInDown.delay(60 * index).duration(320)}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Confirm ${venue.name}`}
        onPress={() => onConfirm(venue.id)}
        style={({ pressed }) => [styles.venue, pressed && styles.venuePressed]}>
        <View style={styles.venueAccent} />
        <View style={styles.venueBody}>
          <Text style={styles.venueType}>{VENUE_TYPE_LABEL[venue.venueType]}</Text>
          <Text style={styles.venueName}>{venue.name}</Text>
          <Text style={styles.venueArea}>{venue.areaLabel}</Text>

          <View style={styles.venueMetaRow}>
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
    </Animated.View>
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
    topicSignalsByPeer,
    signalNotice,
    setPresenceMinutes,
    setSessionTopics,
    setSessionCanShare,
    setSessionWantToHear,
    toggleTopicSignal,
    clearSignalNotice,
    openHere,
    closeHere,
  } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [missingNote, setMissingNote] = useState<string | null>(null);
  const [showOptional, setShowOptional] = useState(false);
  const [customDraft, setCustomDraft] = useState('');

  const activeVenue = venues.find((v) => v.id === activeVenueId);
  const canBrowse = sessionTopics.length >= 1;
  const presetTopics = useMemo(() => new Set<string>(WILLING_TOPIC_CHIPS), []);
  const customTopicChips = useMemo(
    () => sessionTopics.filter((t) => !presetTopics.has(t)),
    [sessionTopics, presetTopics],
  );

  const filteredVenues = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return venues;
    return venues.filter((v) => {
      const hay = `${v.name} ${v.areaLabel} ${VENUE_TYPE_LABEL[v.venueType]}`.toLowerCase();
      return hay.includes(q);
    });
  }, [venues, query]);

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

        {signalNotice ? (
          <Pressable style={styles.notice} onPress={clearSignalNotice}>
            <Text style={styles.noticeText}>{signalNotice}</Text>
            <Text style={styles.noticeDismiss}>Tap to dismiss</Text>
          </Pressable>
        ) : null}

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
              Bench never invents activity. Stay present if you like — you’ll see adults only when
              they also open Here.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            <Text style={styles.tipHint}>
              Tap their 愿意聊 / 可以分享 (multi-ok) — they get a tip before you invite.
            </Text>
            {adultsHere.map((adult, index) => (
              <Layer2Card
                key={adult.id}
                adult={adult}
                myTopics={sessionTopics}
                selectedSignals={topicSignalsByPeer[adult.id] ?? []}
                onToggleSignal={(signal) => toggleTopicSignal(adult, signal)}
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
        subtitle="Tap a venue card to confirm you’re there. Next: how long you’re open, one topic, then people nearby."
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
        {filteredVenues.map((venue, index) => (
          <VenueCard key={venue.id} venue={venue} index={index} onConfirm={confirmVenue} />
        ))}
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
  personBody: {
    flex: 1,
    gap: 4,
  },
  personMeta: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: palette.ink,
    marginBottom: 4,
  },
  personLine: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: palette.ink,
    marginTop: 4,
  },
  personLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: palette.inkMuted,
  },
  signalLabelSpaced: {
    marginTop: 8,
  },
  signalWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  signalChip: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.mist,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  signalChipOn: {
    backgroundColor: palette.leaf,
    borderColor: palette.leaf,
  },
  signalChipText: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.ink,
  },
  signalChipTextOn: {
    color: palette.white,
  },
  tipHint: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: palette.inkMuted,
    marginBottom: 4,
  },
  tipped: {
    marginTop: 4,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: palette.leafDeep,
  },
  notice: {
    backgroundColor: palette.mistDeep,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.leaf,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 4,
  },
  noticeText: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: palette.leafDeep,
  },
  noticeDismiss: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: palette.inkMuted,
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
  inviteBtn: {
    paddingTop: 2,
  },
  chev: {
    fontFamily: fonts.bodyBold,
    color: palette.leaf,
    fontSize: 13,
  },
});
