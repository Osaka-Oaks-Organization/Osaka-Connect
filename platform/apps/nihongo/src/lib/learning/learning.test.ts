import { describe, expect, it } from 'vitest';
import { answersMatch, normalizeAnswer, shuffleCopy } from './index';

describe('learning toolkit', () => {
  it('matches romaji and hiragana answers', () => {
    expect(answersMatch('ありがとう', 'arigatou')).toBe(true);
    expect(answersMatch('arigatou', 'ありがとう')).toBe(true);
    expect(answersMatch('こんにちは', 'konnichiha')).toBe(true);
    expect(answersMatch('hello', 'bye')).toBe(false);
  });

  it('normalizes whitespace', () => {
    expect(normalizeAnswer('  Kon Ni  ')).toBe('konni');
  });

  it('shuffles without mutating source length', () => {
    const src = [1, 2, 3, 4];
    const out = shuffleCopy(src);
    expect(out).toHaveLength(4);
    expect(src).toEqual([1, 2, 3, 4]);
  });
});
