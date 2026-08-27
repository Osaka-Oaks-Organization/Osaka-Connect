import { describe, expect, it } from 'vitest';
import { toCents, normalizeDescription } from './money';
import { classifyDescription } from './categorize';
import { reconcile, classifyFailure } from './reconcile';
import { monthlyEquivalent } from './matrix';
import {
  EvidenceError,
  REFUSED,
  acceptNarrative,
  validateClaim,
} from './letters';
import { EXCLUDED, enabledRungs } from './providers';

describe('statement engine ports', () => {
  it('parses the four negation conventions into cents', () => {
    expect(toCents('1,234.56')).toBe(123456);
    expect(toCents('(1,234.56)')).toBe(-123456);
    expect(toCents('-1,234.56')).toBe(-123456);
    expect(toCents('1234.56-')).toBe(-123456);
    expect(toCents('$1,234.56 DR')).toBe(-123456);
    expect(toCents('1.234,56')).toBe(123456);
  });

  it('lets transfers outrank income so DTI is not inflated', () => {
    const v = classifyDescription('ONLINE TRANSFER TO SAVINGS', -50000);
    expect(v.code).toBe('internal_transfer');
    expect(v.kind).toBe('transfer');
  });

  it('classifies payroll credits as income', () => {
    const v = classifyDescription('ADP PAYROLL DIR DEP', 185000);
    expect(v.code).toBe('payroll');
    expect(v.kind).toBe('income');
  });

  it('reconciles opening + sum == closing and localizes chain breaks', () => {
    const ok = reconcile(
      [
        { index: 0, page: 1, amountCents: 1000, balanceCents: 11000 },
        { index: 1, page: 1, amountCents: -250, balanceCents: 10750 },
      ],
      10000,
      10750,
    );
    expect(ok.ok).toBe(true);
    expect(ok.reason).toBe('fully reconciled');

    const broken = reconcile(
      [
        { index: 0, page: 1, amountCents: 1000, balanceCents: 11000 },
        { index: 1, page: 2, amountCents: -250, balanceCents: 9999 },
      ],
      10000,
      10750,
    );
    expect(broken.ok).toBe(false);
    expect(broken.suspectPages).toContain(2);
    expect(classifyFailure(broken, [
      { index: 0, page: 1, amountCents: 1000, balanceCents: 11000 },
      { index: 1, page: 2, amountCents: -250, balanceCents: 9999 },
    ])).toBe('single_row_ocr');
  });

  it('uses 26/12 for biweekly monthly equivalent', () => {
    expect(monthlyEquivalent(100000, 'biweekly')).toBe(Math.round((100000 * 26) / 12));
  });

  it('refuses 609/no-contract and unevidenced not_mine claims', () => {
    expect(REFUSED['609_no_contract']).toMatch(/1681g/);
    expect(() =>
      validateClaim({
        basisKey: '609_no_contract',
        tradelineId: 'x',
        creditor: 'Acme',
        assertedFact: 'delete it',
        evidenceIds: {},
      }),
    ).toThrow(EvidenceError);

    expect(() =>
      validateClaim({
        basisKey: 'not_mine',
        tradelineId: 'x',
        creditor: 'Acme',
        assertedFact: 'not mine',
        evidenceIds: {},
      }),
    ).toThrow(/attestation/);
  });

  it('rejects narratives that smuggle citations or demands', () => {
    expect(acceptNarrative('The balance on page 2 is $1,200.00.')).toBeTruthy();
    expect(acceptNarrative('Under 15 U.S.C. they must delete this.')).toBeNull();
    expect(acceptNarrative('INSUFFICIENT_EVIDENCE')).toBeNull();
  });

  it('keeps PyMuPDF excluded and exposes the hosted ladder', () => {
    expect(EXCLUDED.pymupdf).toMatch(/AGPL/);
    const rungs = enabledRungs('ledgerlens_hosted');
    expect(rungs.map((r) => r.name)).toEqual(['unpdf', 'adobe_extract']);
  });

  it('strips noise from merchant descriptions', () => {
    expect(normalizeDescription('SQ *BLUE BOTTLE 8829 OAKLAND CA 04/12')).toContain(
      'BLUE BOTTLE',
    );
  });
});
