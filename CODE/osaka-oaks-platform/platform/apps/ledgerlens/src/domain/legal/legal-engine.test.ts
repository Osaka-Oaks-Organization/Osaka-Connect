import { describe, expect, it } from 'vitest';
import { evaluateTradelines, explainAuthorities, getCorpusMeta } from './legal-engine';

describe('legal findings engine', () => {
  it('shows an observation but gates letter eligibility until asserted facts exist', () => {
    const tradeline = {
      id: 'tl-1',
      dofd: '2017-01-01',
      isDerogatory: true,
      balance: 500,
      creditLimit: 1000,
    };
    const blocked = evaluateTradelines([tradeline], {}, new Date('2026-08-01T00:00:00Z'));
    const finding = blocked.find((x) => x.ruleCode === 'FCRA_OBSOLETE_COLLECTION');
    expect(finding?.headline).toContain('ended on');
    expect(finding?.letterEligible).toBe(false);
    expect(finding?.missingFacts.map((x) => x.key)).toContain('dofd_correct');

    const unlocked = evaluateTradelines(
      [tradeline],
      { 'tl-1': { dofd_correct: true } },
      new Date('2026-08-01T00:00:00Z'),
    );
    expect(unlocked.find((x) => x.ruleCode === 'FCRA_OBSOLETE_COLLECTION')?.letterEligible).toBe(
      true,
    );
  });

  it('returns pinned authority metadata and reviewed explanations', () => {
    expect(getCorpusMeta().authorityCount).toBeGreaterThan(0);
    const [authority] = explainAuthorities(['usc-15-1681e-b']);
    expect(authority.citation).toContain('1681e(b)');
    expect(authority.plain).toBeTruthy();
    expect(authority.contentHash).toMatch(/^[a-f0-9]{16}$/);
  });
});
