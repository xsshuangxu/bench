import { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fonts, palette, spacing } from '@/constants/Theme';
import {
  COMMON_LANGUAGES,
  canonicalLanguage,
  searchLanguages,
} from '@/lib/languages';

type Props = {
  value: string[];
  onChange: (next: string[]) => void;
};

export function LanguagePicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = useMemo(
    () => value.map(canonicalLanguage).filter(Boolean),
    [value],
  );
  const hits = useMemo(() => searchLanguages(query), [query]);
  const custom = query.trim();
  const canAddCustom =
    custom.length > 0 &&
    !hits.some((name) => name.toLowerCase() === custom.toLowerCase()) &&
    !selected.some((name) => name.toLowerCase() === custom.toLowerCase());

  const setLanguages = (next: string[]) => {
    const unique = next
      .map(canonicalLanguage)
      .filter((name, index, rows) => name && rows.indexOf(name) === index);
    if (!unique.length) return;
    onChange(unique);
  };

  const toggle = (name: string) => {
    const canon = canonicalLanguage(name);
    if (selected.some((item) => item.toLowerCase() === canon.toLowerCase())) {
      if (selected.length === 1) return;
      setLanguages(selected.filter((item) => item.toLowerCase() !== canon.toLowerCase()));
      return;
    }
    setLanguages([...selected, canon]);
  };

  return (
    <View>
      <View style={styles.chips}>
        {selected.map((lang) => (
          <Pressable
            key={lang}
            onPress={() => toggle(lang)}
            style={[styles.chip, styles.chipOn]}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${lang}`}>
            <Text style={[styles.chipText, styles.chipTextOn]}>{lang}</Text>
          </Pressable>
        ))}
        {COMMON_LANGUAGES.filter(
          (lang) => !selected.some((item) => item.toLowerCase() === lang.toLowerCase()),
        )
          .slice(0, 4)
          .map((lang) => (
            <Pressable
              key={lang}
              onPress={() => toggle(lang)}
              style={styles.chip}
              accessibilityRole="button"
              accessibilityLabel={`Add ${lang}`}>
              <Text style={styles.chipText}>{lang}</Text>
            </Pressable>
          ))}
      </View>
      <Pressable
        onPress={() => {
          setQuery('');
          setOpen(true);
        }}
        style={styles.more}
        accessibilityRole="button">
        <Text style={styles.moreText}>More languages</Text>
      </Pressable>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={styles.sheet} edges={['top', 'left', 'right']}>
          <View style={styles.sheetBar}>
            <Text style={styles.sheetTitle}>Languages</Text>
            <Pressable onPress={() => setOpen(false)} accessibilityRole="button">
              <Text style={styles.done}>Done</Text>
            </Pressable>
          </View>
          <Text style={styles.sheetHint}>Search any language. Keep at least one.</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search languages"
            placeholderTextColor={palette.inkMuted}
            style={styles.search}
            autoCorrect={false}
            autoCapitalize="none"
          />
          <ScrollView keyboardShouldPersistTaps="handled">
            {canAddCustom ? (
              <Pressable
                onPress={() => {
                  toggle(custom);
                  setQuery('');
                }}
                style={styles.row}>
                <Text style={styles.rowAdd}>Add “{custom}”</Text>
              </Pressable>
            ) : null}
            {hits.map((name) => {
              const on = selected.some((item) => item.toLowerCase() === name.toLowerCase());
              return (
                <Pressable
                  key={name}
                  onPress={() => toggle(name)}
                  style={styles.row}
                  accessibilityRole="button">
                  <Text style={[styles.rowName, on && styles.rowNameOn]}>{name}</Text>
                  <Text style={styles.check}>{on ? '✓' : ''}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  chips: {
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
    paddingVertical: 8,
  },
  chipOn: {
    backgroundColor: palette.leaf,
    borderColor: palette.leaf,
  },
  chipText: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: palette.ink,
  },
  chipTextOn: {
    color: palette.white,
  },
  more: {
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  moreText: {
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    color: palette.leafDeep,
  },
  sheet: {
    flex: 1,
    backgroundColor: palette.cream,
    paddingHorizontal: spacing.lg,
  },
  sheetBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  sheetTitle: {
    fontFamily: fonts.display,
    fontSize: 26,
    color: palette.ink,
  },
  done: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    color: palette.leafDeep,
  },
  sheetHint: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: palette.inkMuted,
    marginBottom: spacing.sm,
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
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: palette.border,
  },
  rowName: {
    fontFamily: fonts.body,
    fontSize: 16,
    color: palette.ink,
  },
  rowNameOn: {
    fontFamily: fonts.bodySemi,
    color: palette.leafDeep,
  },
  rowAdd: {
    fontFamily: fonts.bodySemi,
    fontSize: 16,
    color: palette.leafDeep,
  },
  check: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    color: palette.leafDeep,
  },
});
