import { normalize } from './normalize';

const KATAKANA_OFFSET = 0x60; // 'ア' - 'あ'

/** Map a kana char (hiragana/katakana) to its vowel mora for shiritori. */
const VOWEL_OF: Record<string, string> = {
  あ: 'あ', か: 'あ', が: 'あ', さ: 'あ', ざ: 'あ', た: 'あ', だ: 'あ',
  な: 'あ', は: 'あ', ば: 'あ', ぱ: 'あ', ま: 'あ', や: 'あ', ら: 'あ', わ: 'あ',
  い: 'い', き: 'い', ぎ: 'い', し: 'い', じ: 'い', ち: 'い', ぢ: 'い',
  に: 'い', ひ: 'い', び: 'い', ぴ: 'い', み: 'い', り: 'い',
  う: 'う', く: 'う', ぐ: 'う', す: 'う', ず: 'う', つ: 'う', づ: 'う',
  ぬ: 'う', ふ: 'う', ぶ: 'う', ぷ: 'う', む: 'う', ゆ: 'う', る: 'う',
  え: 'え', け: 'え', げ: 'え', せ: 'え', ぜ: 'え', て: 'え', で: 'え',
  ね: 'え', へ: 'え', べ: 'え', ぺ: 'え', め: 'え', れ: 'え',
  お: 'お', こ: 'お', ご: 'お', そ: 'お', ぞ: 'お', と: 'お', ど: 'お',
  の: 'お', ほ: 'お', ぼ: 'お', ぽ: 'お', も: 'お', よ: 'お', ろ: 'お', を: 'お',
};

function toHiraganaChar(ch: string): string {
  const code = ch.codePointAt(0);
  if (code == null) return ch;
  // Katakana block → hiragana
  if (code >= 0x30a1 && code <= 0x30f6) {
    return String.fromCodePoint(code - KATAKANA_OFFSET);
  }
  return ch;
}

function toHiragana(text: string): string {
  return [...text].map(toHiraganaChar).join('');
}

/**
 * Last mora for shiritori-style play.
 * Prolonged sound mark ー resolves to the vowel of the preceding kana
 * (e.g. コーヒー → い).
 */
export function getLastMora(word: string): string | null {
  const normalized = toHiragana(normalize(word)).replace(/\s+/g, '');
  if (!normalized) return null;

  let i = normalized.length - 1;
  let ch = normalized[i];

  // Skip trailing ん in some dialects? Keep it — shiritori ends on ん.
  if (ch === 'ー' || ch === 'ｰ') {
    i -= 1;
    if (i < 0) return null;
    ch = normalized[i];
    return VOWEL_OF[ch] ?? ch;
  }

  // Small tsu / ya-yu-yo: return as-is (caller can specialize later)
  return ch;
}

export function getFirstMora(word: string): string | null {
  const normalized = toHiragana(normalize(word)).replace(/\s+/g, '');
  if (!normalized) return null;
  return normalized[0] ?? null;
}
