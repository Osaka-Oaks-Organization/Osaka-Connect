/**
 * Kana utilities for Japanese text processing
 * Salvaged from archived/src-main/domain/kana/
 * Useful for Shiritori and other Japanese word games
 */

// Unicode normalization for consistent Japanese text processing
export function normalize(text: string): string {
  return text.normalize('NFKC');
}

// Hiragana to Mora mapping table
// TODO: Complete this table with all hiragana characters
export const HIRAGANA_TO_MORA: Record<string, string> = {
  'あ': 'あ', 'い': 'い', 'う': 'う', 'え': 'え', 'お': 'お',
  'か': 'か', 'き': 'き', 'く': 'く', 'け': 'け', 'こ': 'こ',
  'が': 'が', 'ぎ': 'ぎ', 'ぐ': 'ぐ', 'げ': 'げ', 'ご': 'ご',
  'さ': 'さ', 'し': 'し', 'す': 'す', 'せ': 'せ', 'そ': 'そ',
  'ざ': 'ざ', 'じ': 'じ', 'ず': 'ず', 'ぜ': 'ぜ', 'ぞ': 'ぞ',
  'た': 'た', 'ち': 'ち', 'つ': 'つ', 'て': 'て', 'と': 'と',
  'だ': 'だ', 'ぢ': 'ぢ', 'づ': 'づ', 'で': 'で', 'ど': 'ど',
  'な': 'な', 'に': 'に', 'ぬ': 'ぬ', 'ね': 'ね', 'の': 'の',
  'は': 'は', 'ひ': 'ひ', 'ふ': 'ふ', 'へ': 'へ', 'ほ': 'ほ',
  'ば': 'ば', 'び': 'び', 'ぶ': 'ぶ', 'べ': 'べ', 'ぼ': 'ぼ',
  'ぱ': 'ぱ', 'ぴ': 'ぴ', 'ぷ': 'ぷ', 'ぺ': 'ぺ', 'ぽ': 'ぽ',
  'ま': 'ま', 'み': 'み', 'む': 'む', 'め': 'め', 'も': 'も',
  'や': 'や', 'ゆ': 'ゆ', 'よ': 'よ',
  'ら': 'ら', 'り': 'り', 'る': 'る', 'れ': 'れ', 'ろ': 'ろ',
  'わ': 'わ', 'を': 'を', 'ん': 'ん',
  // Small tsu (っ) is typically part of the next mora
  'っ': 'っ',
  // Small ya, yu, yo are part of compound mora
  'ゃ': 'ゃ', 'ゅ': 'ゅ', 'ょ': 'ょ',
};

/**
 * Get the last mora of a Japanese word
 * Useful for Shiritori game validation
 * @param word - Japanese word in hiragana/katakana
 * @returns Last mora or null if invalid
 */
export function getLastMora(word: string): string | null {
  const normalized = normalize(word);
  if (!normalized) return null;
  
  const lastChar = normalized[normalized.length - 1];
  return HIRAGANA_TO_MORA[lastChar] || lastChar;
}

/**
 * Get the first mora of a Japanese word
 * Useful for Shiritori game validation
 * @param word - Japanese word in hiragana/katakana
 * @returns First mora or null if invalid
 */
export function getFirstMora(word: string): string | null {
  const normalized = normalize(word);
  if (!normalized) return null;
  
  const firstChar = normalized[0];
  return HIRAGANA_TO_MORA[firstChar] || firstChar;
}

/**
 * Check if a word is valid for Shiritori
 * - Cannot end with ん (n)
 * - Must be at least 2 characters
 * @param word - Japanese word to validate
 * @returns true if valid for Shiritori
 */
export function isValidShiritoriWord(word: string): boolean {
  if (!word || word.length < 2) return false;
  
  const lastMora = getLastMora(word);
  return lastMora !== 'ん' && lastMora !== null;
}

/**
 * Check if two words can be chained in Shiritori
 * @param previousWord - The previous word
 * @param nextWord - The next word
 * @returns true if next word can follow previous word
 */
export function canChain(previousWord: string, nextWord: string): boolean {
  const lastMora = getLastMora(previousWord);
  const firstMora = getFirstMora(nextWord);
  
  return lastMora === firstMora && isValidShiritoriWord(nextWord);
}

/**
 * Convert katakana to hiragana
 * @param text - Text containing katakana
 * @returns Text with katakana converted to hiragana
 */
export function katakanaToHiragana(text: string): string {
  return text.replace(/[\u30A0-\u30FF]/g, (char) => {
    const code = char.charCodeAt(0) - 0x60;
    return String.fromCharCode(code);
  });
}

/**
 * Convert hiragana to katakana
 * @param text - Text containing hiragana
 * @returns Text with hiragana converted to katakana
 */
export function hiraganaToKatakana(text: string): string {
  return text.replace(/[\u3040-\u309F]/g, (char) => {
    const code = char.charCodeAt(0) + 0x60;
    return String.fromCharCode(code);
  });
}

/**
 * Check if text contains hiragana
 * @param text - Text to check
 * @returns true if text contains hiragana
 */
export function hasHiragana(text: string): boolean {
  return /[\u3040-\u309F]/.test(text);
}

/**
 * Check if text contains katakana
 * @param text - Text to check
 * @returns true if text contains katakana
 */
export function hasKatakana(text: string): boolean {
  return /[\u30A0-\u30FF]/.test(text);
}

/**
 * Check if text contains kanji
 * @param text - Text to check
 * @returns true if text contains kanji
 */
export function hasKanji(text: string): boolean {
  return /[\u4E00-\u9FAF]/.test(text);
}

/**
 * Count mora in a Japanese word
 * @param word - Japanese word
 * @returns Number of mora
 */
export function countMora(word: string): number {
  const normalized = normalize(word);
  let count = 0;
  
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized[i];
    // Small characters (ゃ, ゅ, ょ, っ) don't count as separate mora
    if (!/[ゃゅょっ]/.test(char)) {
      count++;
    }
  }
  
  return count;
}
