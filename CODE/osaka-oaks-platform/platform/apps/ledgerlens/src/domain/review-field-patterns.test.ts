import { describe, expect, it } from 'vitest';
import {
  isInstitutionMailCity,
  parseAmountInput,
  parseDateInput,
  parseLast4,
  splitDatedDescriptor,
} from './review-field-patterns';

describe('review-field-patterns', () => {
  it('parses amounts', () => {
    expect(parseAmountInput('215.67')).toBe(215.67);
    expect(parseAmountInput('$1,100.00')).toBe(1100);
    expect(parseAmountInput('nope')).toBeNull();
  });

  it('parses military and spaced dates', () => {
    expect(parseDateInput('14 NOV 2025')).toBe('2025-11-14');
    expect(parseDateInput('2025 12 13')).toBe('2025-12-13');
  });

  it('splits dated OCR descriptors', () => {
    expect(splitDatedDescriptor('2025 12 13 STMSSCM')).toEqual({
      dateIso: '2025-12-13',
      merchant: 'STMSSCM',
    });
  });

  it('flags institution mail cities', () => {
    expect(isInstitutionMailCity('MERRIFIELD')).toBe(true);
    expect(isInstitutionMailCity('Austin')).toBe(false);
  });

  it('parses last4', () => {
    expect(parseLast4('9809')).toBe('9809');
    expect(parseLast4('12')).toBe('12');
  });
});
