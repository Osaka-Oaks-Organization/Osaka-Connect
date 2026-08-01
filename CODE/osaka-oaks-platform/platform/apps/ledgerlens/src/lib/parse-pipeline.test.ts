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
    expect(bundle.result.records.some((record) => record.recordType === 'debt_balance')).toBe(true);
    expect(JSON.parse(bundle.prettyJson).meta.personId).toBe('person-owner-1');
    expect(bundle.prettyJson).toContain('\n  "meta"');
  });
});
