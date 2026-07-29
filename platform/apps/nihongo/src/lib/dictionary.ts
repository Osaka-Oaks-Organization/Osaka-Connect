import { WORD_BANK, type WordEntry } from './words';

/** Extra dictionary entries beyond the daily bank. */
const EXTRA: WordEntry[] = [
  {
    id: 'watashi',
    jp: '私',
    reading: 'watashi',
    en: 'I / me',
    exampleJp: '私は学生です。',
    exampleEn: 'I am a student.',
  },
  {
    id: 'anata',
    jp: 'あなた',
    reading: 'anata',
    en: 'you',
    exampleJp: 'あなたのお名前は？',
    exampleEn: 'What is your name?',
  },
  {
    id: 'desu',
    jp: 'です',
    reading: 'desu',
    en: 'is / am / are (polite)',
    exampleJp: 'これは本です。',
    exampleEn: 'This is a book.',
  },
  {
    id: 'masu',
    jp: 'ます',
    reading: 'masu',
    en: 'polite verb ending',
    exampleJp: '食べます / 飲みます',
    exampleEn: 'eat (polite) / drink (polite)',
  },
  {
    id: 'hai',
    jp: 'はい',
    reading: 'hai',
    en: 'yes',
    exampleJp: 'はい、そうです。',
    exampleEn: 'Yes, that is right.',
  },
  {
    id: 'iie',
    jp: 'いいえ',
    reading: 'iie',
    en: 'no',
    exampleJp: 'いいえ、違います。',
    exampleEn: 'No, that is wrong.',
  },
  {
    id: 'nihongo',
    jp: '日本語',
    reading: 'nihongo',
    en: 'Japanese language',
    exampleJp: '日本語を勉強しています。',
    exampleEn: 'I am studying Japanese.',
  },
  {
    id: 'eigo',
    jp: '英語',
    reading: 'eigo',
    en: 'English language',
    exampleJp: '英語で話してもいいですか？',
    exampleEn: 'May I speak in English?',
  },
  {
    id: 'austin',
    jp: 'オースティン',
    reading: 'oosutin',
    en: 'Austin',
    exampleJp: 'オースティンに住んでいます。',
    exampleEn: 'I live in Austin.',
  },
  {
    id: 'shizuoka',
    jp: '静岡',
    reading: 'shizuoka',
    en: 'Shizuoka',
    exampleJp: '静岡のお茶は有名です。',
    exampleEn: 'Shizuoka tea is famous.',
  },
  {
    id: 'ocha',
    jp: 'お茶',
    reading: 'ocha',
    en: 'tea',
    exampleJp: 'お茶を一杯どうぞ。',
    exampleEn: 'Please have a cup of tea.',
  },
  {
    id: 'mizu',
    jp: '水',
    reading: 'mizu',
    en: 'water',
    exampleJp: '水をください。',
    exampleEn: 'Water, please.',
  },
];

export const DICTIONARY: WordEntry[] = [...WORD_BANK, ...EXTRA];

export function searchDictionary(query: string): WordEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return DICTIONARY.slice(0, 24);
  return DICTIONARY.filter(
    (w) =>
      w.jp.includes(query.trim()) ||
      w.reading.toLowerCase().includes(q) ||
      w.en.toLowerCase().includes(q) ||
      w.id.includes(q),
  ).slice(0, 40);
}
