import { describe, expect, it } from 'vitest';
import { scanBannedPhrases } from './banned-phrases';
import { generateDisputeLetter } from '../dispute-letter';

describe('banned phrases + letter gate', () => {
  it('flags legal conclusions', () => {
    const r = scanBannedPhrases('They violated federal law and must be deleted');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.matches).toContain('violated');
  });

  it('blocks letter generation on banned phrases', () => {
    expect(() =>
      generateDisputeLetter({
        recipientType: 'credit_bureau',
        consumerName: 'Alex',
        consumerAddress: '1 Main',
        reportBureau: 'Experian',
        reportDate: '2026-07-01',
        accountName: 'Example',
        maskedAccountNumber: 'XXXX',
        disputedField: 'status',
        reportedValue: 'late',
        factualExplanation: 'This is illegal and must be deleted from my file immediately.',
        requestedAction: 'investigate',
        supportingDocuments: [],
        attestation: true,
      }),
    ).toThrow(/Letter blocked/);
  });
});
