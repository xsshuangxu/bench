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
import { Screen } from '@/components/ui/Screen';
import { fonts, palette, spacing } from '@/constants/Theme';
import { useApp } from '@/context/AppContext';
import { WILLING_TOPIC_CHIPS } from '@/types/bench';

const LANG_OPTIONS = ['English', '中文', 'Español', 'Other'];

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

  const toggleLang = (lang: string) => {
    setLanguages((prev) => {
      if (prev.includes(lang)) {
        if (prev.length === 1) return prev;
        return prev.filter((l) => l !== lang);
      }
      return [...prev, lang];
    });
  };

  const canContinue =
    handle.trim().length >= 1 && firstName.trim().length >= 1 && topics.length > 0;

  return (
    <Screen scroll>
      <HeroCopy
        title="Open lightly"
        subtitle="Handle + languages + what you’re willing to discuss. No company, title, or photo required."
      />

      <Text style={styles.label}>Handle (initial or nickname)</Text>
      <TextInput
        value={handle}
        onChangeText={(t) => setHandle(t.slice(0, 12))}
        style={styles.input}
        placeholder="M"
        placeholderTextColor={palette.inkMuted}
        autoCapitalize="characters"
      />

      <Text style={styles.label}>First name (shown only after accept)</Text>
      <TextInput
        value={firstName}
        onChangeText={setFirstName}
        style={styles.input}
        placeholderTextColor={palette.inkMuted}
      />

      <Text style={styles.label}>Languages</Text>
      <View style={styles.topics}>
        {LANG_OPTIONS.map((lang) => {
          const on = languages.includes(lang);
          return (
            <Pressable
              key={lang}
              onPress={() => toggleLang(lang)}
              style={[styles.topic, on && styles.topicOn]}>
              <Text style={[styles.topicText, on && styles.topicTextOn]}>{lang}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>愿意聊 · any topics (≥1)</Text>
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
          {showOptional ? 'Hide optional' : 'Optional: 可以分享 / 想听听'}
        </Text>
      </Pressable>
      {showOptional ? (
        <>
          <Text style={styles.label}>可以分享</Text>
          <TextInput
            value={canShare}
            onChangeText={setCanShare}
            style={styles.input}
            placeholder="Short perspective (skip OK)"
            placeholderTextColor={palette.inkMuted}
            maxLength={60}
          />
          <Text style={styles.label}>想听听</Text>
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
            languages,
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
