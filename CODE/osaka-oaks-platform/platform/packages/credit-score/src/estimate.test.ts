import { describe, expect, it } from 'vitest';
import {
  estimateFromLiabilities,
  simulatePaydown,
  type LiabilityAccount,
} from './index';

const sample: LiabilityAccount[] = [
  {
    id: '1',
    name: 'Visa',
    kind: 'credit_card',
    balance: 4500,
    limit: 5000,
    pastDue: false,
    ageMonths: 60,
  },
  {
    id: '2',
    name: 'Student',
    kind: 'student',
    balance: 12000,
    limit: null,
    ageMonths: 48,
  },
];

describe('credit-score proxy', () => {
  it('estimates a score in 300–850', () => {
    const est = estimateFromLiabilities(sample);
    expect(est.score).toBeGreaterThanOrEqual(300);
    expect(est.score).toBeLessThanOrEqual(850);
    expect(est.source).toBe('liabilities_proxy');
    expect(est.utilization).toBeCloseTo(0.9, 2);
  });

  it('paydown improves utilization and usually score', () => {
    const sim = simulatePaydown(sample, 2000);
    expect(sim.utilizationAfter).toBeLessThan(sim.utilizationBefore);
    expect(sim.after.score).toBeGreaterThanOrEqual(sim.before.score);
  });
});
