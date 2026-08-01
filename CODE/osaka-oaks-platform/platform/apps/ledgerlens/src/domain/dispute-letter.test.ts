import { describe, expect, it } from 'vitest';
import { generateDisputeLetter } from './dispute-letter';

describe('generateDisputeLetter', () => {
  it('requires attestation and a factual explanation', () => {
    expect(() =>
      generateDisputeLetter({
        recipientType: 'credit_bureau',
        consumerName: 'Alex',
        consumerAddress: '1 Main St',
        reportBureau: 'Experian',
        reportDate: '2026-07-01',
        accountName: 'Example Bank',
        maskedAccountNumber: 'XXXX4821',
        disputedField: 'payment status',
        reportedValue: '60 days late',
        factualExplanation: 'Payment was on time.',
        requestedAction: 'investigate',
        supportingDocuments: ['Statement'],
        attestation: false,
      }),
    ).toThrow(/Attestation/);
  });

  it('builds a fact-specific draft (not a vague 609 letter)', () => {
    const draft = generateDisputeLetter({
      recipientType: 'credit_bureau',
      consumerName: 'Alex Consumer',
      consumerAddress: '1 Main St\nAustin, TX 78701',
      reportBureau: 'Experian',
      reportDate: 'July 1, 2026',
      accountName: 'Example Bank',
      maskedAccountNumber: 'XXXX4821',
      disputedField: 'payment status',
      reportedValue: '60 days late in May 2026',
      consumerClaimedValue: 'Current / paid on May 14, 2026',
      factualExplanation:
        'My enclosed account statement shows the payment was received on May 14, 2026.',
      requestedAction: 'correct',
      supportingDocuments: ['May 2026 account statement'],
      attestation: true,
    });

    expect(draft.body).toContain('Example Bank');
    expect(draft.body).toContain('XXXX4821');
    expect(draft.body).toContain('May 14, 2026');
    expect(draft.disclaimer).toMatch(/not legal advice/i);
    expect(draft.evidenceChecklist.length).toBeGreaterThan(1);
  });
});
