import { describe, expect, it } from 'vitest';
import { extractStatementAccount } from './statement-account';

describe('extractStatementAccount', () => {
  it('pulls Everyday Checking account number', () => {
    const text = 'Navy Federal Credit Union\nEveryDay Checking - 7155519809\nBalance';
    const info = extractStatementAccount(text, 'nfcu.pdf');
    expect(info.accountNumber).toBe('7155519809');
    expect(info.accountLast4).toBe('9809');
    expect(info.accountKey).toBe('acct:9809');
    expect(info.accountNumberMasked).toContain('9809');
    expect(info.accountTitle).toMatch(/checking/i);
  });

  it('uses knownNumbers when header parse misses', () => {
    const info = extractStatementAccount('No acct here', undefined, ['1234567890']);
    expect(info.accountLast4).toBe('7890');
    expect(info.accountKey).toBe('acct:7890');
  });
});
