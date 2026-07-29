export type WordEntry = {
  id: string;
  jp: string;
  reading: string;
  en: string;
  exampleJp: string;
  exampleEn: string;
};

/** Curated daily words — index by day-of-year. */
export const WORD_BANK: WordEntry[] = [
  {
    id: 'konnichiwa',
    jp: 'こんにちは',
    reading: 'konnichiwa',
    en: 'hello / good afternoon',
    exampleJp: 'こんにちは、元気ですか？',
    exampleEn: 'Hello, how are you?',
  },
  {
    id: 'arigatou',
    jp: 'ありがとう',
    reading: 'arigatou',
    en: 'thank you',
    exampleJp: '手伝ってくれてありがとう。',
    exampleEn: 'Thank you for helping me.',
  },
  {
    id: 'ohayou',
    jp: 'おはよう',
    reading: 'ohayou',
    en: 'good morning (casual)',
    exampleJp: 'おはよう！今日もがんばろう。',
    exampleEn: "Morning! Let's do our best today.",
  },
  {
    id: 'sumimasen',
    jp: 'すみません',
    reading: 'sumimasen',
    en: 'excuse me / sorry',
    exampleJp: 'すみません、駅はどこですか？',
    exampleEn: 'Excuse me, where is the station?',
  },
  {
    id: 'taberu',
    jp: '食べる',
    reading: 'taberu',
    en: 'to eat',
    exampleJp: '寿司を食べたいです。',
    exampleEn: 'I want to eat sushi.',
  },
  {
    id: 'nomu',
    jp: '飲む',
    reading: 'nomu',
    en: 'to drink',
    exampleJp: 'お茶を飲みます。',
    exampleEn: 'I drink tea.',
  },
  {
    id: 'iku',
    jp: '行く',
    reading: 'iku',
    en: 'to go',
    exampleJp: '明日、静岡へ行きます。',
    exampleEn: 'Tomorrow I will go to Shizuoka.',
  },
  {
    id: 'kuru',
    jp: '来る',
    reading: 'kuru',
    en: 'to come',
    exampleJp: '友達が家に来ます。',
    exampleEn: 'A friend is coming to my house.',
  },
  {
    id: 'miru',
    jp: '見る',
    reading: 'miru',
    en: 'to see / watch',
    exampleJp: '映画を見ましょう。',
    exampleEn: "Let's watch a movie.",
  },
  {
    id: 'kiku',
    jp: '聞く',
    reading: 'kiku',
    en: 'to listen / ask',
    exampleJp: '音楽を聞いています。',
    exampleEn: 'I am listening to music.',
  },
  {
    id: 'hanasu',
    jp: '話す',
    reading: 'hanasu',
    en: 'to speak',
    exampleJp: '日本語を話します。',
    exampleEn: 'I speak Japanese.',
  },
  {
    id: 'yomu',
    jp: '読む',
    reading: 'yomu',
    en: 'to read',
    exampleJp: '毎日、本を読みます。',
    exampleEn: 'I read a book every day.',
  },
  {
    id: 'kaku',
    jp: '書く',
    reading: 'kaku',
    en: 'to write',
    exampleJp: '日記を書きます。',
    exampleEn: 'I write a diary.',
  },
  {
    id: 'tomodachi',
    jp: '友達',
    reading: 'tomodachi',
    en: 'friend',
    exampleJp: '新しい友達ができました。',
    exampleEn: 'I made a new friend.',
  },
  {
    id: 'sensei',
    jp: '先生',
    reading: 'sensei',
    en: 'teacher',
    exampleJp: '先生に質問します。',
    exampleEn: 'I will ask the teacher a question.',
  },
  {
    id: 'gakkou',
    jp: '学校',
    reading: 'gakkou',
    en: 'school',
    exampleJp: '学校へ歩いて行きます。',
    exampleEn: 'I walk to school.',
  },
  {
    id: 'uchi',
    jp: '家',
    reading: 'uchi / ie',
    en: 'home / house',
    exampleJp: '家で日本語を勉強します。',
    exampleEn: 'I study Japanese at home.',
  },
  {
    id: 'ame',
    jp: '雨',
    reading: 'ame',
    en: 'rain',
    exampleJp: '今日は雨です。',
    exampleEn: 'It is raining today.',
  },
  {
    id: 'hare',
    jp: '晴れ',
    reading: 'hare',
    en: 'sunny / clear weather',
    exampleJp: 'オースティンは晴れです。',
    exampleEn: 'It is sunny in Austin.',
  },
  {
    id: 'tenki',
    jp: '天気',
    reading: 'tenki',
    en: 'weather',
    exampleJp: '静岡の天気はどうですか？',
    exampleEn: 'How is the weather in Shizuoka?',
  },
  {
    id: 'asa',
    jp: '朝',
    reading: 'asa',
    en: 'morning',
    exampleJp: '朝ごはんを食べました。',
    exampleEn: 'I ate breakfast.',
  },
  {
    id: 'yoru',
    jp: '夜',
    reading: 'yoru',
    en: 'night',
    exampleJp: '夜遅くまで勉強しました。',
    exampleEn: 'I studied late into the night.',
  },
  {
    id: 'isogashii',
    jp: '忙しい',
    reading: 'isogashii',
    en: 'busy',
    exampleJp: '今日はとても忙しいです。',
    exampleEn: 'I am very busy today.',
  },
  {
    id: 'tanoshii',
    jp: '楽しい',
    reading: 'tanoshii',
    en: 'fun / enjoyable',
    exampleJp: '日本語の勉強は楽しいです。',
    exampleEn: 'Studying Japanese is fun.',
  },
  {
    id: 'muzukashii',
    jp: '難しい',
    reading: 'muzukashii',
    en: 'difficult',
    exampleJp: '漢字は少し難しいです。',
    exampleEn: 'Kanji is a little difficult.',
  },
  {
    id: 'yasashii',
    jp: '優しい',
    reading: 'yasashii',
    en: 'kind / gentle',
    exampleJp: '先生は優しいです。',
    exampleEn: 'The teacher is kind.',
  },
  {
    id: 'oishii',
    jp: '美味しい',
    reading: 'oishii',
    en: 'delicious',
    exampleJp: 'このラーメンは美味しいです。',
    exampleEn: 'This ramen is delicious.',
  },
  {
    id: 'genki',
    jp: '元気',
    reading: 'genki',
    en: 'healthy / energetic / fine',
    exampleJp: '元気ですか？',
    exampleEn: 'How are you? (Are you well?)',
  },
  {
    id: 'daijoubu',
    jp: '大丈夫',
    reading: 'daijoubu',
    en: 'okay / all right',
    exampleJp: '大丈夫です、心配しないで。',
    exampleEn: "It's okay, don't worry.",
  },
  {
    id: 'onegai',
    jp: 'お願い',
    reading: 'onegai',
    en: 'request / please',
    exampleJp: 'お願いします。',
    exampleEn: 'Please (do this for me).',
  },
  {
    id: 'mata',
    jp: 'また',
    reading: 'mata',
    en: 'again / later',
    exampleJp: 'また会いましょう。',
    exampleEn: "Let's meet again.",
  },
];

export function dayOfYear(d = new Date()): number {
  const start = new Date(d.getFullYear(), 0, 0);
  const diff = d.getTime() - start.getTime();
  return Math.floor(diff / 86_400_000);
}

export function wordOfTheDay(d = new Date()): WordEntry {
  const idx = dayOfYear(d) % WORD_BANK.length;
  return WORD_BANK[idx]!;
}
