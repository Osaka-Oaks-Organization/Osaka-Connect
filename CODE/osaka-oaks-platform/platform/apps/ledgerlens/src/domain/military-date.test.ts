import { describe, expect, it } from 'vitest';
import { toIsoDate, toMilitaryDate, toMilitaryDateCompact } from './military-date';

describe('military-date', () => {
  it('formats ISO as DD MMM YYYY', () => {
    expect(toMilitaryDate('2025-11-14')).toBe('14 NOV 2025');
    expect(toMilitaryDateCompact('2025-11-14')).toBe('14NOV2025');
  });

  it('parses bank MM-DD-YY, MM/DD/YYYY, and spaced YMD', () => {
    expect(toIsoDate('11-14-25')).toBe('2025-11-14');
    expect(toIsoDate('11/14/2025')).toBe('2025-11-14');
    expect(toIsoDate('2025 12 13')).toBe('2025-12-13');
  });

  it('parses military input', () => {
    expect(toIsoDate('14 NOV 2025')).toBe('2025-11-14');
    expect(toIsoDate('14NOV2025')).toBe('2025-11-14');
  });

  it('rejects invalid calendar dates', () => {
    expect(toIsoDate('2025-02-31')).toBeNull();
    expect(toMilitaryDate(null)).toBe('—');
  });
});
