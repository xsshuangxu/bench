import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import type { FeedbackRating } from '@/types/bench';

export default function FeedbackScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const { meetSession, submitFeedback } = useApp();
  const [rating, setRating] = useState<FeedbackRating>(4);
  const [note, setNote] = useState('');
  const [didMeet, setDidMeet] = useState(true);
  const [wasUseful, setWasUseful] = useState(true);
  const [wantKeepInTouch, setWantKeepInTouch] = useState(false);

  const session = meetSession?.id === sessionId ? meetSession : meetSession;

  return (
    <Screen scroll>
      <HeroCopy
        title="How was the meet?"
        subtitle={
          session
            ? `Private notes about your talk with ${session.peerFirstName}. Only mutual “Keep in touch” unlocks contacts / LinkedIn-style exchange.`
            : 'Thanks for meeting face-to-face.'
        }
      />

      <Text style={styles.label}>Did you meet in person?</Text>
      <View style={styles.toggleRow}>
        <ToggleChip label="Yes" active={didMeet} onPress={() => setDidMeet(true)} />
        <ToggleChip label="No" active={!didMeet} onPress={() => setDidMeet(false)} />
      </View>

      <Text style={styles.label}>Was it useful?</Text>
      <View style={styles.toggleRow}>
        <ToggleChip label="Yes" active={wasUseful} onPress={() => setWasUseful(true)} />
        <ToggleChip label="Not really" active={!wasUseful} onPress={() => setWasUseful(false)} />
      </View>

      <Text style={styles.label}>Rating</Text>
      <View style={styles.ratings}>
        {([1, 2, 3, 4, 5] as FeedbackRating[]).map((n) => (
          <Pressable
            key={n}
            onPress={() => setRating(n)}
            style={[styles.rating, rating === n && styles.ratingOn]}>
            <Text style={[styles.ratingText, rating === n && styles.ratingTextOn]}>{n}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Keep in touch? (mutual only)</Text>
      <View style={styles.toggleRow}>
        <ToggleChip
          label="Yes — keep in touch"
          active={wantKeepInTouch}
          onPress={() => setWantKeepInTouch(true)}
        />
        <ToggleChip
          label="No thanks"
          active={!wantKeepInTouch}
          onPress={() => setWantKeepInTouch(false)}
        />
      </View>

      <Text style={styles.label}>Optional note (adults only)</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        style={styles.input}
        placeholder="Clear, respectful, on-topic…"
        placeholderTextColor={palette.inkMuted}
        multiline
      />

      <Button
        label="Submit feedback"
        onPress={() => {
          if (sessionId) {
            submitFeedback(sessionId, {
              rating,
              note: note.trim(),
              didMeet,
              wasUseful,
              wantKeepInTouch,
            });
          }
          router.replace('/(tabs)/connections');
        }}
        style={styles.cta}
      />
    </Screen>
  );
}

function ToggleChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipOn]}>
      <Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.bodySemi,
    color: palette.inkMuted,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.white,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  chipOn: {
    backgroundColor: palette.leaf,
    borderColor: palette.leaf,
  },
  chipText: {
    fontFamily: fonts.bodySemi,
    color: palette.ink,
  },
  chipTextOn: {
    color: palette.white,
  },
  ratings: {
    flexDirection: 'row',
    gap: 10,
  },
  rating: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratingOn: {
    backgroundColor: palette.leaf,
    borderColor: palette.leaf,
  },
  ratingText: {
    fontFamily: fonts.bodyBold,
    fontSize: 18,
    color: palette.ink,
  },
  ratingTextOn: {
    color: palette.white,
  },
  input: {
    minHeight: 100,
    backgroundColor: palette.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.border,
    padding: spacing.md,
    fontFamily: fonts.body,
    fontSize: 16,
    color: palette.ink,
    textAlignVertical: 'top',
  },
  cta: {
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
});
