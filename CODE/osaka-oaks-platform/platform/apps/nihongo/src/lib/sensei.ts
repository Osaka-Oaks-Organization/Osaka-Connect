/** Lightweight on-device Sensei replies until an LLM is wired. */

const REPLIES: { match: RegExp; en: string; ja: string }[] = [
  {
    match: /thank|ありがとう|arigatou/i,
    en: 'Polite: 「ありがとうございます」 (arigatou gozaimasu). Casual: 「ありがとう」. Even more polite after receiving help: 「どうもありがとうございます」.',
    ja: '丁寧：ありがとうございます。カジュアル：ありがとう。さらに丁寧：どうもありがとうございます。',
  },
  {
    match: /hello|こんにちは|konnichiwa|hi\b/i,
    en: 'Daytime hello: 「こんにちは」. Morning: 「おはよう」 / polite 「おはようございます」. Evening: 「こんばんは」.',
    ja: '昼：こんにちは。朝：おはよう／おはようございます。晩：こんばんは。',
  },
  {
    match: /sorry|excuse|すみません|sumimasen/i,
    en: '「すみません」 covers “excuse me” and a light “sorry”. For a deeper apology: 「ごめんなさい」 or 「申し訳ございません」 (very formal).',
    ja: 'すみませんは「失礼」と軽い謝罪。深い謝罪はごめんなさい／申し訳ございません。',
  },
  {
    match: /hiragana|ひらがな|kana|かな/i,
    en: 'Start with the あいうえお row, then かきくけこ. Play the Kana Quest game for drills, then open Curriculum → Hiragana quest.',
    ja: 'あいうえおから始めて、かきくけこへ。ゲームの「かなクエスト」とカリキュラムのひらがなクエストがおすすめです。',
  },
  {
    match: /particle|は\b|が\b|を\b|助詞/i,
    en: 'は (wa) marks the topic: 私は学生です. が marks the subject of focus. を (o) marks the object: 本を読みます.',
    ja: 'はは話題、がは焦点の主語、をは目的語（本を読みます）。',
  },
  {
    match: /weather|天気|tenki|rain|sunny/i,
    en: '今日は晴れです (It is sunny today). 雨です (It is raining). Check the weather strip on Home for Austin and Shizuoka live conditions.',
    ja: '今日は晴れです／雨です。ホームの天気バーでオースティンと静岡を確認できます。',
  },
  {
    match: /desu|ます|polite|丁寧/i,
    en: 'です / ます make speech polite. Noun: これは本です. Verb: 食べます. Curriculum → Polite bridge covers patterns.',
    ja: 'です・ますで丁寧に。名詞：これは本です。動詞：食べます。カリキュラム「丁寧の橋」へ。',
  },
  {
    match: /austin|オースティン|shizuoka|静岡/i,
    en: 'This quest bridges Austin, Texas and Shizuoka, Japan — same learner path, two local clocks and weather feeds on the splash page.',
    ja: 'このクエストはテキサス州オースティンと静岡をつなぎます。スプラッシュでふたつの天気と日付が見られます。',
  },
];

const FALLBACK = {
  en: 'Great question. Try the Dictionary for the word, Curriculum for a structured unit, or rephrase (e.g. “how do I say thank you?”). I answer best about greetings, kana, particles, and polite forms.',
  ja: 'いい質問です。単語は辞書、体系はカリキュラムへ。または「ありがとうの言い方は？」のように聞き直してください。あいさつ・かな・助詞・丁寧形が得意です。',
};

export function senseiReply(
  input: string,
  locale: 'en' | 'ja',
): string {
  const hit = REPLIES.find((r) => r.match.test(input));
  if (!hit) return FALLBACK[locale];
  return locale === 'ja' ? hit.ja : hit.en;
}
