import { describe, expect, it } from 'vitest';
import { buildAmortizationSchedule, paymentForTerm, simulatePayoffStrategy } from './debt';

describe('debt actuarial calculations', () => {
  it('calculates a fixed payment and pays the balance to zero', () => {
    const payment = paymentForTerm(10_000, 6, 36);
    expect(payment).toBeCloseTo(304.22, 2);
    const schedule = buildAmortizationSchedule(10_000, 6, payment);
    expect(schedule).toHaveLength(36);
    expect(schedule.at(-1)?.balance).toBe(0);
  });

  it('avalanche prioritizes the highest APR', () => {
    const result = simulatePayoffStrategy([
      { id: 'low', name: 'Low', balance: 1000, aprAnnual: 5, minPayment: 50 },
      { id: 'high', name: 'High', balance: 1000, aprAnnual: 20, minPayment: 50 },
    ], 100, 'avalanche');
    expect(result.order[0]).toBe('high');
    expect(result.schedule.at(-1)?.remaining).toBe(0);
  });
});
