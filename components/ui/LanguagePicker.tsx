import { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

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

const FALLBACK_TOP = Platform.OS === 'ios' ? 54 : 24;

function uniqueLanguages(rows: string[]): string[] {
  return rows
    .map(canonicalLanguage)
    .filter((name, index, list) => name && list.indexOf(name) === index);
}

export function LanguagePicker({ value, onChange }: Props) {
  const hostInsets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState<string[]>([]);

  const selected = useMemo(
    () => uniqueLanguages(value).length ? uniqueLanguages(value) : ['English'],
    [value],
  );
  const hits = useMemo(() => searchLanguages(query), [query]);
  const custom = query.trim();
  const canAddCustom =
    custom.length > 0 &&
    !hits.some((name) => name.toLowerCase() === custom.toLowerCase()) &&
    !draft.some((name) => name.toLowerCase() === custom.toLowerCase());

  const openSheet = () => {
    setDraft(selected);
    setQuery('');
    setOpen(true);
  };

  const closeSheet = () => {
    setOpen(false);
    setQuery('');
  };

  const saveSheet = () => {
    const next = uniqueLanguages(draft);
    if (!next.length) return;
    onChange(next);
    closeSheet();
  };

  const toggleChip = (name: string) => {
    const canon = canonicalLanguage(name);
    if (selected.some((item) => item.toLowerCase() === canon.toLowerCase())) {
      if (selected.length === 1) return;
      onChange(selected.filter((item) => item.toLowerCase() !== canon.toLowerCase()));
      return;
    }
    onChange([...selected, canon]);
  };

  const toggleDraft = (name: string) => {
    const canon = canonicalLanguage(name);
    setDraft((prev) => {
      if (prev.some((item) => item.toLowerCase() === canon.toLowerCase())) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item.toLowerCase() !== canon.toLowerCase());
      }
      return [...prev, canon];
    });
  };

  return (
    <View>
      <View style={styles.chips}>
        {selected.map((lang) => (
          <Pressable
            key={lang}
            onPress={() => toggleChip(lang)}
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
              onPress={() => toggleChip(lang)}
              style={styles.chip}
              accessibilityRole="button"
              accessibilityLabel={`Add ${lang}`}>
              <Text style={styles.chipText}>{lang}</Text>
            </Pressable>
          ))}
      </View>
      <Pressable onPress={openSheet} style={styles.more} accessibilityRole="button">
        <Text style={styles.moreText}>More languages</Text>
      </Pressable>

      <Modal
        visible={open}
        animationType="slide"
        presentationStyle={Platform.OS === 'ios' ? 'fullScreen' : undefined}
        onRequestClose={closeSheet}>
        <SafeAreaProvider>
          <LanguageSheet
            hostTop={hostInsets.top}
            hostBottom={hostInsets.bottom}
            query={query}
            onQuery={setQuery}
            draft={draft}
            hits={hits}
            canAddCustom={canAddCustom}
            custom={custom}
            onToggle={toggleDraft}
            onBack={closeSheet}
            onSave={saveSheet}
          />
        </SafeAreaProvider>
      </Modal>
    </View>
  );
}

function LanguageSheet({
  hostTop,
  hostBottom,
  query,
  onQuery,
  draft,
  hits,
  canAddCustom,
  custom,
  onToggle,
  onBack,
  onSave,
}: {
  hostTop: number;
  hostBottom: number;
  query: string;
  onQuery: (value: string) => void;
  draft: string[];
  hits: string[];
  canAddCustom: boolean;
  custom: string;
  onToggle: (name: string) => void;
  onBack: () => void;
  onSave: () => void;
}) {
  const modalInsets = useSafeAreaInsets();
  const topPad = Math.max(modalInsets.top, hostTop, FALLBACK_TOP);
  const bottomPad = Math.max(modalInsets.bottom, hostBottom, 16);

  return (
    <View style={[styles.sheet, { paddingTop: topPad, paddingBottom: bottomPad }]}>
      <View style={styles.nav}>
        <Pressable
          onPress={onBack}
          hitSlop={12}
          style={styles.navBtn}
          accessibilityRole="button"
          accessibilityLabel="Back">
          <Text style={styles.navBtnText}>Back</Text>
        </Pressable>
        <Pressable
          onPress={onSave}
          hitSlop={12}
          style={styles.navBtn}
          accessibilityRole="button"
          accessibilityLabel="Save languages">
          <Text style={styles.navSaveText}>Save</Text>
        </Pressable>
      </View>
      <Text style={styles.sheetTitle}>Languages</Text>
      <Text style={styles.sheetHint}>Search any language. Keep at least one.</Text>
      <TextInput
        value={query}
        onChangeText={onQuery}
        placeholder="Search languages"
        placeholderTextColor={palette.inkMuted}
        style={styles.search}
        autoCorrect={false}
        autoCapitalize="none"
      />
      <ScrollView keyboardShouldPersistTaps="handled">
        {canAddCustom ? (
          <Pressable
            onPress={() => onToggle(custom)}
            style={styles.row}
            accessibilityRole="button">
            <Text style={styles.rowAdd}>Add “{custom}”</Text>
          </Pressable>
        ) : null}
        {hits.map((name) => {
          const on = draft.some((item) => item.toLowerCase() === name.toLowerCase());
          return (
            <Pressable
              key={name}
              onPress={() => onToggle(name)}
              style={styles.row}
              accessibilityRole="button">
              <Text style={[styles.rowName, on && styles.rowNameOn]}>{name}</Text>
              <Text style={styles.check}>{on ? '✓' : ''}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <Pressable onPress={onSave} style={styles.saveBar} accessibilityRole="button">
        <Text style={styles.saveBarText}>Save</Text>
      </Pressable>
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
    minHeight: 44,
    justifyContent: 'center',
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
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    marginBottom: spacing.sm,
  },
  navBtn: {
    minHeight: 44,
    minWidth: 64,
    justifyContent: 'center',
  },
  navBtnText: {
    fontFamily: fonts.bodySemi,
    fontSize: 16,
    color: palette.inkMuted,
  },
  navSaveText: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    color: palette.leafDeep,
    textAlign: 'right',
  },
  sheetTitle: {
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 32,
    color: palette.ink,
    marginBottom: 4,
  },
  sheetHint: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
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
    minHeight: 48,
    paddingVertical: 12,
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
  saveBar: {
    marginTop: spacing.md,
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: palette.leaf,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBarText: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    color: palette.white,
  },
});
