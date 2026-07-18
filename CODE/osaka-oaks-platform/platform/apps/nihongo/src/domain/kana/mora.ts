import { normalize } from './normalize';
import { HIRAGANA_TO_MORA } from './tables';

export function getLastMora(word: string): string | null {
  const normalized = normalize(word);
  if (!normalized) return null;
  
  const lastChar = normalized[normalized.length - 1];
  return HIRAGANA_TO_MORA[lastChar] || lastChar;
}

export function getFirstMora(word: string): string | null {
  const normalized = normalize(word);
  if (!normalized) return null;
  
  const firstChar = normalized[0];
  return HIRAGANA_TO_MORA[firstChar] || firstChar;
}
