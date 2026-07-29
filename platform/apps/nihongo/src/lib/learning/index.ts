/**
 * EN ↔ JA learning toolkit (romaji/kana helpers).
 * Built on wanakana + small quiz utilities — advanced JS for drills.
 */
import {
  toHiragana,
  toKatakana,
  toRomaji,
  isHiragana,
  isKatakana,
  isRomaji,
  isJapanese,
} from 'wanakana';

export const learning = {
  toHiragana,
  toKatakana,
  toRomaji,
  isHiragana,
  isKatakana,
  isRomaji,
  isJapanese,
} as const;

/** Normalize user input for lenient quiz matching. */
export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/-/g, '');
}

/** Compare romaji answers with hiragana/katakana equivalents accepted. */
export function answersMatch(expected: string, given: string): boolean {
  const a = normalizeAnswer(expected);
  const b = normalizeAnswer(given);
  if (!a || !b) return false;
  if (a === b) return true;

  const forms = (s: string): Set<string> => {
    const hira = normalizeAnswer(toHiragana(s));
    const kata = normalizeAnswer(toKatakana(s));
    const roma = normalizeAnswer(toRomaji(s));
    const romaFromHira = normalizeAnswer(toRomaji(hira || s));
    return new Set([s, hira, kata, roma, romaFromHira].filter(Boolean));
  };

  const left = forms(a);
  const right = forms(b);
  for (const value of left) {
    if (right.has(value)) return true;
  }
  return false;
}

export function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

export function shuffleCopy<T>(arr: readonly T[]): T[] {
  return shuffleInPlace([...arr]);
}

/** Build n-choice quiz options including the correct item. */
export function buildChoices<T>(
  correct: T,
  pool: readonly T[],
  count = 4,
  keyFn: (item: T) => string = String,
): T[] {
  const others = shuffleCopy(
    pool.filter((p) => keyFn(p) !== keyFn(correct)),
  ).slice(0, Math.max(0, count - 1));
  return shuffleCopy([correct, ...others]);
}

export type DrillCard = {
  id: string;
  prompt: string;
  promptLang: 'en' | 'ja' | 'romaji';
  answer: string;
  answerLang: 'en' | 'ja' | 'romaji';
  hint?: string;
};

export function gradeDrill(card: DrillCard, given: string): boolean {
  return answersMatch(card.answer, given);
}
