import { describe, expect, it } from 'vitest';
import { analyzeCreditReport } from './credit-report';

describe('credit report analysis', () => {
  it('parses a transparent estimate without claiming an official score', () => {
    const result = analyzeCreditReport(`Experian Credit Report

EXAMPLE BANK
Account Number: XXXX4821
Account Type: Revolving credit card
Balance: $4,700.00
Credit Limit: $10,000.00
Payment Status: Current`);

    expect(result.bureau).toBe('experian');
    expect(result.tradelines).toHaveLength(1);
    expect(result.metrics.utilizationOverall).toBeCloseTo(0.47);
    expect(result.estimate.disclaimer).toContain('not a FICO Score');
  });

  it('labels matching tradelines as a possible duplicate, not a violation', () => {
    const block = `EXAMPLE BANK\nAccount Number: XXXX4821\nAccount Type: Revolving\nBalance: $100\nCredit Limit: $1,000`;
    const result = analyzeCreditReport(`Equifax\n\n${block}\n\n${block}`);
    expect(result.potentialIssues[0]?.type).toBe('duplicate_account');
    expect(result.potentialIssues[0]?.explanation).toContain('Possible');
  });

  it('extracts reported delinquency and activity dates for deterministic review rules', () => {
    const result = analyzeCreditReport(`TransUnion

EXAMPLE COLLECTION
Account Number: XXXX9911
Account Type: Collection
Balance: $500
Date of First Delinquency: 01/15/2017
Date of Last Activity: 12/01/2016
Payment Status: Collection`);

    expect(result.tradelines[0]?.dateOfFirstDelinquency).toBe('01/15/2017');
    expect(result.tradelines[0]?.lastActivityDate).toBe('12/01/2016');
  });

  it('parses Adobe-style Equifax label/value rows without colons', () => {
    const result = analyzeCreditReport(
      `EQUIFAX CREDIT REPORT
Account Name
CHASE CARD
Account Number
XXXX1234
Account Type
Revolving
Balance
$1,250
Credit Limit
$5,000
Payment Status
Current
Date Opened
03/14/2021`,
      'EQUIFAX_creditReport.pdf',
    );

    expect(result.bureau).toBe('equifax');
    expect(result.tradelines).toHaveLength(1);
    expect(result.tradelines[0]?.creditorName).toBe('CHASE CARD');
    expect(result.tradelines[0]?.balance).toBe(1250);
    expect(result.tradelines[0]?.creditLimit).toBe(5000);
  });
});
