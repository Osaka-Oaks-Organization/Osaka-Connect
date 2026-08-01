import { describe, expect, it } from 'vitest';
import { buildParseBundle } from './parse-pipeline';

describe('buildParseBundle', () => {
  it('creates owner-scoped, pretty JSON metadata with auditable records', () => {
    const bundle = buildParseBundle({
      personId: 'person-owner-1',
      filename: 'nfcu-loan.pdf',
      mimeType: 'application/pdf',
      byteLength: 1234,
      pageCount: 2,
      text: 'Navy Federal Loan Statement\nRemaining Balance $41,259.08\nInterest Rate 7.19%',
      amounts: [
        {
          amount: 41259.08,
          context: 'Remaining Balance $41,259.08',
          label: 'Remaining Balance',
          confidence: 0.96,
          frequency: 'monthly',
          suggestedFlow: 'debt',
          sourceDoc: 'nfcu-loan.pdf',
          noise: false,
        },
      ],
      rates: [
        {
          rate: 7.19,
          kind: 'apr',
          context: 'Interest Rate 7.19%',
          confidence: 0.95,
          sourceDoc: 'nfcu-loan.pdf',
        },
      ],
      pipeline: ['local:unpdf'],
    });

    expect(bundle.meta.personId).toBe('person-owner-1');
    expect(bundle.meta.retained).toBe(true);
    expect(bundle.meta.documentType).toBe('loan_statement');
    expect(bundle.meta.company).toBe('Navy Federal Credit Union');
    expect(bundle.locationLabel).toContain('Navy Federal');
    expect(bundle.result.records.some((record) => record.recordType === 'debt_balance')).toBe(true);
    expect(JSON.parse(bundle.prettyJson).meta.personId).toBe('person-owner-1');
    expect(bundle.prettyJson).toContain('\n  "meta"');
  });

  it('extracts mailing city/state/ZIP into meta.location', () => {
    const bundle = buildParseBundle({
      personId: 'person-owner-1',
      filename: '2026 06 13 STMSSCM.pdf',
      byteLength: 800,
      text: [
        'Navy Federal Credit Union',
        'P.O. BOX 3000',
        'MERRIFIELD VA 22119-3000',
        'Share Statement',
        'Principal Balance $1,747.85',
      ].join('\n'),
      amounts: [],
      rates: [],
      pipeline: ['local:unpdf'],
    });

    expect(bundle.meta.company).toBe('Navy Federal Credit Union');
    expect(bundle.meta.location.city?.toUpperCase()).toBe('MERRIFIELD');
    expect(bundle.meta.location.state).toBe('VA');
    expect(bundle.meta.location.postal).toMatch(/^22119/);
    expect(bundle.locationLabel).toMatch(/Navy Federal/i);
  });
});
