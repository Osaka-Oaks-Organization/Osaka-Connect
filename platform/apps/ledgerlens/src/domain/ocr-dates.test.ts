import { describe, expect, it } from 'vitest';
import {
  dateSearchText,
  documentDateFromText,
  extractOcrDates,
  nearestOcrDate,
} from './ocr-dates';
import { parseAmountsFromText } from './pdf-amounts';

describe('ocr dates', () => {
  it('parses slash, ISO, and month-name dates', () => {
    const hits = extractOcrDates('Pay date 08/31/2026 ISO 2026-08-31 August 31, 2026');
    expect(hits.some((h) => h.iso === '2026-08-31')).toBe(true);
  });

  it('prefers a labeled statement date', () => {
    expect(
      documentDateFromText('Comcast\nStatement date: 09/01/2026\nAmount due $142.33'),
    ).toBe('2026-09-01');
  });

  it('attaches the nearby date to an amount', () => {
    const hits = parseAmountsFromText(
      '08/15/2026 REGULAR PAY $2,139.20\n08/31/2026 FEDERAL TAX $143.30',
    );
    const pay = hits.find((h) => h.amount === 2139.2);
    const tax = hits.find((h) => h.amount === 143.3);
    expect(pay?.date).toBe('2026-08-15');
    expect(tax?.date).toBe('2026-08-31');
  });

  it('falls back to the document date when the line has none', () => {
    const hits = parseAmountsFromText('Statement date 07/04/2026\nNet pay $500.00');
    expect(hits[0]?.date).toBe('2026-07-04');
  });

  it('matches common date queries', () => {
    const hay = dateSearchText('2026-08-31').toLowerCase();
    expect(hay).toContain('08/31/2026');
    expect(hay).toContain('august 31');
  });

  it('picks the closer date to an amount index', () => {
    const text = '01/01/2026 xxxxxxxxxxxxxxxx $10.00 12/31/2026';
    const dollar = text.indexOf('$10.00');
    expect(nearestOcrDate(text, dollar)).toBe('2026-01-01');
  });
});
