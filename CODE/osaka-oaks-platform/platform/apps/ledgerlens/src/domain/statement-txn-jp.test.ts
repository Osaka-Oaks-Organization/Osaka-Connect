import { describe, expect, it } from 'vitest';
import {
  expandKabushiki,
  normalizeJpText,
  parseJpDate,
  parseJpLine,
} from './statement-txn-jp';

describe('JP statement Stage 2', () => {
  it('NFKC-normalizes half-width katakana', () => {
    // NFKC widens half-width kana; digraph collapse (シヨ→ショ) needs jaconv later.
    expect(normalizeJpText('ｶ)ﾆﾎﾝｼﾖｳｼﾞ')).toBe('カ)ニホンシヨウジ');
  });

  it('parses Reiwa era dates', () => {
    expect(parseJpDate('令和8年6月1日')).toBe('2026-06-01');
    expect(parseJpDate('R8.6.4')).toBe('2026-06-04');
  });

  it('expands 前株 / 後株', () => {
    expect(expandKabushiki('カ)ヤマダ').clean).toBe('株式会社ヤマダ');
    expect(expandKabushiki('ヤマダ(カ').clean).toBe('ヤマダ株式会社');
  });

  it('parses transfer line with JPY whole yen (no ÷100)', () => {
    const t = parseJpLine('令和8年6月1日 振込 カ)ニホンショウジ 1,250円');
    expect(t?.kind).toBe('transfer_in');
    expect(t?.amount).toBe(1250);
    expect(t?.merchantClean).toContain('株式会社');
    expect(t?.needsLlm).toBe(false);
  });
});
