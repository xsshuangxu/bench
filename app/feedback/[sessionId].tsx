import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';

export default function FeedbackScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const { meetSession, submitFeedback } = useApp();
  const [wantKeepInTouch, setWantKeepInTouch] = useState<boolean | null>(null);

  const session = meetSession?.id === sessionId ? meetSession : meetSession;
  const peerName = session?.peerFirstName ?? 'them';

  return (
    <Screen scroll>
      <HeroCopy
        title="Keep in touch?"
        subtitle={`Only if both you and ${peerName} say yes do we unlock contacts / LinkedIn-style exchange. One-sided interest stays private.`}
      />

      <View style={styles.choices}>
        <Choice
          label="Yes — keep in touch"
          hint="Unlocks contact exchange if they also say yes"
          active={wantKeepInTouch === true}
          onPress={() => setWantKeepInTouch(true)}
        />
        <Choice
          label="No thanks"
          hint="End here — no contact details shared"
          active={wantKeepInTouch === false}
          onPress={() => setWantKeepInTouch(false)}
        />
      </View>

      <Text style={styles.footnote}>
        We don’t ask for ratings or notes after the talk. The only job of this screen is whether
        both of you want a way to continue later.
      </Text>

      <Button
        label="Done"
        disabled={wantKeepInTouch === null}
        onPress={() => {
          if (sessionId && wantKeepInTouch !== null) {
            submitFeedback(sessionId, { wantKeepInTouch });
          }
          router.replace('/(tabs)/connections');
        }}
        style={styles.cta}
      />
    </Screen>
  );
}

function Choice({
  label,
  hint,
  active,
  onPress,
}: {
  label: string;
  hint: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.choice, active && styles.choiceOn]}>
      <Text style={[styles.choiceLabel, active && styles.choiceLabelOn]}>{label}</Text>
      <Text style={[styles.choiceHint, active && styles.choiceHintOn]}>{hint}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choices: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  choice: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.white,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: 4,
  },
  choiceOn: {
    backgroundColor: palette.leaf,
    borderColor: palette.leaf,
  },
  choiceLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 17,
    color: palette.ink,
  },
  choiceLabelOn: {
    color: palette.white,
  },
  choiceHint: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: palette.inkMuted,
  },
  choiceHintOn: {
    color: 'rgba(255,255,255,0.85)',
  },
  footnote: {
    marginTop: spacing.lg,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: palette.inkMuted,
  },
  cta: {
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
});
