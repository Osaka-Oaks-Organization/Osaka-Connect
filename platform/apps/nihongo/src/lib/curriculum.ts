export type CurriculumUnit = {
  slug: string;
  titleEn: string;
  titleJa: string;
  level: 'N5' | 'N4' | 'bridge';
  minutes: number;
  goalsEn: string[];
  goalsJa: string[];
  lessons: { id: string; titleEn: string; titleJa: string }[];
};

export const CURRICULUM: CurriculumUnit[] = [
  {
    slug: 'greetings',
    titleEn: 'Greetings & first contact',
    titleJa: 'あいさつと初対面',
    level: 'N5',
    minutes: 25,
    goalsEn: [
      'Say hello at different times of day',
      'Introduce your name politely',
      'Use sumimasen and arigatou',
    ],
    goalsJa: [
      '時間帯ごとのあいさつ',
      '丁寧に自己紹介する',
      'すみません・ありがとうを使う',
    ],
    lessons: [
      { id: 'g1', titleEn: 'Ohayou to oyasumi', titleJa: 'おはよう〜おやすみ' },
      { id: 'g2', titleEn: 'Hajimemashite', titleJa: 'はじめまして' },
      { id: 'g3', titleEn: 'Polite thanks', titleJa: '丁寧なお礼' },
    ],
  },
  {
    slug: 'kana-quest',
    titleEn: 'Hiragana quest',
    titleJa: 'ひらがなクエスト',
    level: 'N5',
    minutes: 40,
    goalsEn: [
      'Read the gojuuon chart',
      'Write basic mora',
      'Recognize dakuten and handakuten',
    ],
    goalsJa: [
      '五十音を読む',
      '基本のもらを書く',
      '濁点・半濁点を見分ける',
    ],
    lessons: [
      { id: 'k1', titleEn: 'あ行〜な行', titleJa: 'あ〜な' },
      { id: 'k2', titleEn: 'は行〜ん', titleJa: 'は〜ん' },
      { id: 'k3', titleEn: 'Voiced sounds', titleJa: '濁音・半濁音' },
    ],
  },
  {
    slug: 'daily-life',
    titleEn: 'Daily life verbs',
    titleJa: '日常生活の動詞',
    level: 'N5',
    minutes: 35,
    goalsEn: [
      'Use taberu, nomu, iku, kuru',
      'Make simple -masu sentences',
      'Talk about Austin ↔ Shizuoka routines',
    ],
    goalsJa: [
      '食べる・飲む・行く・来る',
      'ます形の文を作る',
      'オースティンと静岡の日常を話す',
    ],
    lessons: [
      { id: 'd1', titleEn: 'Eat & drink', titleJa: '食べる・飲む' },
      { id: 'd2', titleEn: 'Go & come', titleJa: '行く・来る' },
      { id: 'd3', titleEn: 'My day', titleJa: '一日の流れ' },
    ],
  },
  {
    slug: 'weather-talk',
    titleEn: 'Weather talk',
    titleJa: '天気の会話',
    level: 'N5',
    minutes: 20,
    goalsEn: [
      'Describe sunny, rainy, cloudy',
      'Ask about today’s weather',
      'Compare Austin and Shizuoka',
    ],
    goalsJa: [
      '晴れ・雨・曇りを言う',
      '今日の天気を尋ねる',
      'オースティンと静岡を比べる',
    ],
    lessons: [
      { id: 'w1', titleEn: 'Tenki words', titleJa: '天気のことば' },
      { id: 'w2', titleEn: 'Asking politely', titleJa: '丁寧に尋ねる' },
    ],
  },
  {
    slug: 'polite-bridge',
    titleEn: 'Polite bridge (desu/masu)',
    titleJa: '丁寧の橋（です・ます）',
    level: 'bridge',
    minutes: 30,
    goalsEn: [
      'Choose casual vs polite',
      'Build X は Y です sentences',
      'Practice with AI Sensei',
    ],
    goalsJa: [
      'カジュアルと丁寧を選ぶ',
      'X は Y です を作る',
      'AI 先生で練習する',
    ],
    lessons: [
      { id: 'p1', titleEn: 'Desu patterns', titleJa: 'ですの型' },
      { id: 'p2', titleEn: 'Masu patterns', titleJa: 'ますの型' },
      { id: 'p3', titleEn: 'Sensei practice', titleJa: '先生と練習' },
    ],
  },
  {
    slug: 'katakana-signs',
    titleEn: 'Katakana on signs',
    titleJa: '看板のカタカナ',
    level: 'N4',
    minutes: 30,
    goalsEn: [
      'Read loanwords on menus',
      'Spot Austin / Texas loanwords',
      'Practice coffee-shop orders',
    ],
    goalsJa: [
      'メニューの外来語を読む',
      'オースティン／テキサス語を見つける',
      'カフェで注文練習',
    ],
    lessons: [
      { id: 'c1', titleEn: 'Food loanwords', titleJa: '食べ物の外来語' },
      { id: 'c2', titleEn: 'Ordering', titleJa: '注文する' },
    ],
  },
];

export function getUnit(slug: string): CurriculumUnit | undefined {
  return CURRICULUM.find((u) => u.slug === slug);
}
