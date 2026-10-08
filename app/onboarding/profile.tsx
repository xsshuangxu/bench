import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  Pressable,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { HeroCopy } from '@/components/ui/HeroCopy';
import { LanguagePicker } from '@/components/ui/LanguagePicker';
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import { normalizeLanguages } from '@/lib/languages';
import { WILLING_TOPIC_CHIPS } from '@/types/bench';

export default function ProfileSetupScreen() {
  const { saveProfile } = useApp();
  const [handle, setHandle] = useState('A');
  const [firstName, setFirstName] = useState('Alex');
  const [languages, setLanguages] = useState<string[]>(['English']);
  const [topics, setTopics] = useState<string[]>(['Partnerships', 'Product idea']);
  const [customDraft, setCustomDraft] = useState('');
  const [canShare, setCanShare] = useState('');
  const [wantToHear, setWantToHear] = useState('');
  const [showOptional, setShowOptional] = useState(false);

  const presetTopics = useMemo(() => new Set<string>(WILLING_TOPIC_CHIPS), []);
  const customTopicChips = useMemo(
    () => topics.filter((t) => !presetTopics.has(t)),
    [topics, presetTopics],
  );

  const toggleTopic = (topic: string) => {
    setTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic],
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
      setTopics((prev) => (prev.includes(presetHit) ? prev : [...prev, presetHit]));
    } else {
      setTopics((prev) =>
        prev.some((t) => t.toLowerCase() === capped.toLowerCase())
          ? prev
          : [...prev, capped],
      );
    }
    setCustomDraft('');
  };

  const canContinue =
    handle.trim().length >= 1 && firstName.trim().length >= 1 && topics.length > 0;

  return (
    <Screen scroll>
      <HeroCopy
        title="Open lightly"
        subtitle="Initial, languages, and what you’re willing to discuss."
      />

      <Text style={styles.label}>Initial</Text>
      <TextInput
        value={handle}
        onChangeText={(t) => setHandle(t.slice(0, 12))}
        style={styles.input}
        placeholder="A"
        placeholderTextColor={palette.inkMuted}
        autoCapitalize="characters"
      />
      <Text style={styles.hint}>Shown before someone accepts. First name stays private.</Text>

      <Text style={styles.label}>First name</Text>
      <TextInput
        value={firstName}
        onChangeText={setFirstName}
        style={styles.input}
        placeholderTextColor={palette.inkMuted}
      />

      <Text style={styles.label}>Languages</Text>
      <LanguagePicker value={languages} onChange={setLanguages} />

      <Text style={styles.label}>Topics · pick at least one</Text>
      <View style={styles.topics}>
        {[...WILLING_TOPIC_CHIPS, ...customTopicChips].map((topic) => {
          const on = topics.includes(topic);
          return (
            <Pressable
              key={topic}
              onPress={() => toggleTopic(topic)}
              style={[styles.topic, on && styles.topicOn]}>
              <Text style={[styles.topicText, on && styles.topicTextOn]}>{topic}</Text>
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

      <Pressable onPress={() => setShowOptional((v) => !v)}>
        <Text style={styles.optionalToggle}>
          {showOptional ? 'Hide optional' : 'Optional: Can share / Want to hear'}
        </Text>
      </Pressable>
      {showOptional ? (
        <>
          <Text style={styles.label}>Can share</Text>
          <TextInput
            value={canShare}
            onChangeText={setCanShare}
            style={styles.input}
            placeholder="A short perspective (skip OK)"
            placeholderTextColor={palette.inkMuted}
            maxLength={60}
          />
          <Text style={styles.label}>Want to hear</Text>
          <TextInput
            value={wantToHear}
            onChangeText={setWantToHear}
            style={styles.input}
            placeholder="What you hope to hear (skip OK)"
            placeholderTextColor={palette.inkMuted}
            maxLength={60}
          />
        </>
      ) : null}

      <Button
        label="Enter GoodTen"
        disabled={!canContinue}
        onPress={() => {
          saveProfile({
            handle: handle.trim(),
            firstName: firstName.trim(),
            languages: normalizeLanguages(languages),
            willingTopics: topics,
            canShare: canShare.trim() || undefined,
            wantToHear: wantToHear.trim() || undefined,
          });
          router.replace('/(tabs)/here');
        }}
        style={styles.cta}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.inkMuted,
    marginBottom: 6,
    marginTop: spacing.md,
  },
  hint: {
    marginTop: 6,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: palette.inkMuted,
  },
  input: {
    backgroundColor: palette.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontFamily: fonts.body,
    fontSize: 16,
    color: palette.ink,
  },
  topics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  topic: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.white,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  topicOn: {
    backgroundColor: palette.leaf,
    borderColor: palette.leaf,
  },
  topicText: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: palette.ink,
  },
  topicTextOn: {
    color: palette.white,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.sm,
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
    marginTop: spacing.md,
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: palette.leaf,
  },
  cta: {
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
});
