import { describe, expect, it } from 'vitest';
import {
  applyOverride,
  parseDescriptor,
  parseDescriptors,
} from './descriptor-parser';

describe('descriptor-parser', () => {
  it('parses Apple Cash as remote merchant HQ', () => {
    const r = parseDescriptor(
      'POS Debit- Debit Card 1685 05-15-26 Apple Cash Balance 1Infiniteloop CA',
    );
    expect(r.channel).toBe('pos_debit');
    expect(r.cardLast4).toBe('1685');
    expect(r.merchantName).toBe('Apple');
    expect(r.locationIsMerchantHq).toBe(true);
    expect(r.resolvedBy).toMatch(/dictionary/);
  });

  it('parses H-E-B with store number', () => {
    const r = parseDescriptor(
      'POS Debit- Debit Card 1685 05-16-26 H-E-B #781 Georgetown TX',
    );
    expect(r.merchantName).toBe('H-E-B');
    expect(r.storeNumber).toBe('781');
    expect(r.state).toBe('TX');
    expect(r.category).toBe('Groceries');
  });

  it('exits internal transfers without merchant LLM path', () => {
    const r = parseDescriptor(
      'Transfer To Checking Chkg Line Of Credit Advance',
    );
    expect(r.channel === 'loc_advance' || r.channel === 'transfer').toBe(true);
    expect(r.needsLlm).toBe(false);
    expect(r.resolvedBy).toBe('rule');
  });

  it('user override writes dictionary for future rows', () => {
    const raw =
      'POS Debit- Debit Card 1685 05-16-26 SHELL OIL 574412 ROUND ROCK TX';
    const first = parseDescriptor(raw);
    const { dictionary } = applyOverride(
      {},
      {
        merchantBlob: first.merchantBlob || 'SHELL OIL',
        name: 'Shell',
        category: 'Transport',
      },
    );
    const again = parseDescriptor(raw, dictionary);
    expect(again.merchantName).toBe('Shell');
    expect(again.category).toBe('Transport');
  });

  it('batches descriptors', () => {
    const { records, reviewCount } = parseDescriptors([
      'POS Debit- Debit Card 1685 05-16-26 H-E-B #781 Georgetown TX',
      'Transfer To Checking Chkg Line Of Credit Advance',
    ]);
    expect(records).toHaveLength(2);
    expect(typeof reviewCount).toBe('number');
  });
});
