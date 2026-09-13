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

  const session = meetSession?.id === sessionId ? meetSession : meetSession;

  return (
    <Screen scroll>
      <HeroCopy
        title="How was the meet?"
        subtitle={
          session
            ? `Quick note about your talk with ${session.peerName}. Helps keep Bench respectful.`
            : 'Thanks for meeting face-to-face.'
        }
      />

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
          if (sessionId) submitFeedback(sessionId, rating, note.trim());
          router.replace('/(tabs)/connections');
        }}
        style={styles.cta}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.bodySemi,
    color: palette.inkMuted,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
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
  },
});
