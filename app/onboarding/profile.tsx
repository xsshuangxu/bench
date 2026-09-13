import { router } from 'expo-router';
import { useState } from 'react';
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

const TOPIC_OPTIONS = [
  'Hiring',
  'Partnerships',
  'Side projects',
  'Product',
  'Sales',
  'Design',
  'Fundraising',
  'Local collabs',
];

export default function ProfileSetupScreen() {
  const { saveProfile } = useApp();
  const [displayName, setDisplayName] = useState('Alex M.');
  const [headline, setHeadline] = useState('Operator · early-stage');
  const [bio, setBio] = useState('Happy to trade notes for 15 minutes while kids play.');
  const [topics, setTopics] = useState<string[]>(['Partnerships', 'Product']);

  const toggleTopic = (topic: string) => {
    setTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic].slice(0, 4),
    );
  };

  const canContinue = displayName.trim().length > 1 && headline.trim().length > 1 && topics.length > 0;

  return (
    <Screen scroll>
      <HeroCopy
        title="Your adult profile"
        subtitle="Only adult professional context. Nothing about children."
      />

      <Text style={styles.label}>Display name</Text>
      <TextInput
        value={displayName}
        onChangeText={setDisplayName}
        style={styles.input}
        placeholderTextColor={palette.inkMuted}
      />

      <Text style={styles.label}>Headline</Text>
      <TextInput
        value={headline}
        onChangeText={setHeadline}
        style={styles.input}
        placeholderTextColor={palette.inkMuted}
      />

      <Text style={styles.label}>Short bio</Text>
      <TextInput
        value={bio}
        onChangeText={setBio}
        style={[styles.input, styles.bio]}
        multiline
        placeholderTextColor={palette.inkMuted}
      />

      <Text style={styles.label}>Topics (up to 4)</Text>
      <View style={styles.topics}>
        {TOPIC_OPTIONS.map((topic) => {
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

      <Button
        label="Enter Bench"
        disabled={!canContinue}
        onPress={() => {
          saveProfile({
            displayName: displayName.trim(),
            headline: headline.trim(),
            bio: bio.trim(),
            topics,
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
  bio: {
    minHeight: 88,
    textAlignVertical: 'top',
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
  cta: {
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
});
