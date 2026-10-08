/** Common spoken languages, English names. Search covers aliases such as 中文. */
export const LANGUAGES: { name: string; aliases: string[] }[] = [
  { name: 'Afrikaans', aliases: [] },
  { name: 'Albanian', aliases: [] },
  { name: 'Amharic', aliases: ['አማርኛ'] },
  { name: 'Arabic', aliases: ['العربية'] },
  { name: 'Armenian', aliases: [] },
  { name: 'Assamese', aliases: [] },
  { name: 'Azerbaijani', aliases: [] },
  { name: 'Basque', aliases: [] },
  { name: 'Belarusian', aliases: [] },
  { name: 'Bengali', aliases: ['বাংলা'] },
  { name: 'Bosnian', aliases: [] },
  { name: 'Bulgarian', aliases: [] },
  { name: 'Burmese', aliases: ['Myanmar'] },
  { name: 'Catalan', aliases: [] },
  { name: 'Cebuano', aliases: [] },
  { name: 'Chinese', aliases: ['中文', 'Mandarin', 'Cantonese'] },
  { name: 'Croatian', aliases: [] },
  { name: 'Czech', aliases: [] },
  { name: 'Danish', aliases: [] },
  { name: 'Dutch', aliases: ['Nederlands'] },
  { name: 'English', aliases: [] },
  { name: 'Estonian', aliases: [] },
  { name: 'Filipino', aliases: ['Tagalog'] },
  { name: 'Finnish', aliases: [] },
  { name: 'French', aliases: ['Français'] },
  { name: 'Galician', aliases: [] },
  { name: 'Georgian', aliases: [] },
  { name: 'German', aliases: ['Deutsch'] },
  { name: 'Greek', aliases: [] },
  { name: 'Gujarati', aliases: [] },
  { name: 'Haitian Creole', aliases: [] },
  { name: 'Hausa', aliases: [] },
  { name: 'Hebrew', aliases: ['עברית'] },
  { name: 'Hindi', aliases: ['हिन्दी'] },
  { name: 'Hungarian', aliases: [] },
  { name: 'Icelandic', aliases: [] },
  { name: 'Igbo', aliases: [] },
  { name: 'Indonesian', aliases: ['Bahasa Indonesia'] },
  { name: 'Irish', aliases: [] },
  { name: 'Italian', aliases: ['Italiano'] },
  { name: 'Japanese', aliases: ['日本語'] },
  { name: 'Javanese', aliases: [] },
  { name: 'Kannada', aliases: [] },
  { name: 'Kazakh', aliases: [] },
  { name: 'Khmer', aliases: [] },
  { name: 'Korean', aliases: ['한국어'] },
  { name: 'Kurdish', aliases: [] },
  { name: 'Kyrgyz', aliases: [] },
  { name: 'Lao', aliases: [] },
  { name: 'Latvian', aliases: [] },
  { name: 'Lithuanian', aliases: [] },
  { name: 'Macedonian', aliases: [] },
  { name: 'Malay', aliases: ['Bahasa Melayu'] },
  { name: 'Malayalam', aliases: [] },
  { name: 'Maltese', aliases: [] },
  { name: 'Marathi', aliases: [] },
  { name: 'Mongolian', aliases: [] },
  { name: 'Nepali', aliases: [] },
  { name: 'Norwegian', aliases: [] },
  { name: 'Oromo', aliases: [] },
  { name: 'Pashto', aliases: [] },
  { name: 'Persian', aliases: ['Farsi'] },
  { name: 'Polish', aliases: ['Polski'] },
  { name: 'Portuguese', aliases: ['Português'] },
  { name: 'Punjabi', aliases: [] },
  { name: 'Romanian', aliases: [] },
  { name: 'Russian', aliases: ['Русский'] },
  { name: 'Serbian', aliases: [] },
  { name: 'Sinhala', aliases: [] },
  { name: 'Slovak', aliases: [] },
  { name: 'Slovenian', aliases: [] },
  { name: 'Somali', aliases: [] },
  { name: 'Spanish', aliases: ['Español'] },
  { name: 'Swahili', aliases: [] },
  { name: 'Swedish', aliases: ['Svenska'] },
  { name: 'Tamil', aliases: [] },
  { name: 'Telugu', aliases: [] },
  { name: 'Thai', aliases: ['ไทย'] },
  { name: 'Turkish', aliases: ['Türkçe'] },
  { name: 'Ukrainian', aliases: [] },
  { name: 'Urdu', aliases: ['اردو'] },
  { name: 'Uzbek', aliases: [] },
  { name: 'Vietnamese', aliases: ['Tiếng Việt'] },
  { name: 'Welsh', aliases: [] },
  { name: 'Xhosa', aliases: [] },
  { name: 'Yoruba', aliases: [] },
  { name: 'Zulu', aliases: [] },
];

export const COMMON_LANGUAGES = [
  'English',
  'Spanish',
  'Chinese',
  'French',
  'Arabic',
  'Hindi',
  'Portuguese',
  'German',
  'Japanese',
  'Korean',
] as const;

export function languageNames(): string[] {
  return LANGUAGES.map((row) => row.name);
}

export function canonicalLanguage(raw: string): string {
  const q = raw.trim();
  if (!q) return q;
  const hit = LANGUAGES.find(
    (row) =>
      row.name.toLowerCase() === q.toLowerCase() ||
      row.aliases.some((alias) => alias.toLowerCase() === q.toLowerCase()),
  );
  return hit?.name ?? q;
}

export function normalizeLanguages(raw: string[]): string[] {
  const next: string[] = [];
  for (const item of raw) {
    const name = canonicalLanguage(item);
    if (name && !next.some((x) => x.toLowerCase() === name.toLowerCase())) {
      next.push(name);
    }
  }
  return next.length ? next : ['English'];
}

export function searchLanguages(query: string): string[] {
  const q = query.trim().toLowerCase();
  const names = languageNames();
  if (!q) return names;
  return names.filter((name) => {
    const row = LANGUAGES.find((item) => item.name === name);
    if (name.toLowerCase().includes(q)) return true;
    return row?.aliases.some((alias) => alias.toLowerCase().includes(q)) ?? false;
  });
}
