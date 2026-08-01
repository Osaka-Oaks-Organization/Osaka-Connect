import { describe, expect, it } from 'vitest';
import { draftsFromLiabilities } from './liabilities-to-calendar';

describe('draftsFromLiabilities', () => {
  it('maps credit next due + minimum payment', () => {
    const drafts = draftsFromLiabilities(
      {
        credit: [
          {
            account_id: 'acc_1',
            minimum_payment_amount: 45.5,
            next_payment_due_date: '2026-08-15',
            aprs: [{ apr_percentage: 17.9, apr_type: 'purchase_apr' }],
          },
        ],
      },
      [{ account_id: 'acc_1', name: 'NFCU Visa', mask: '1234' }],
    );
    expect(drafts).toHaveLength(1);
    expect(drafts[0].dueOn).toBe('2026-08-15');
    expect(drafts[0].amountCents).toBe(4550);
    expect(drafts[0].title).toContain('NFCU Visa');
    expect(drafts[0].kind).toBe('credit');
  });

  it('skips liabilities without a due date', () => {
    const drafts = draftsFromLiabilities(
      { credit: [{ account_id: 'acc_2', minimum_payment_amount: 10 }] },
      [],
    );
    expect(drafts).toEqual([]);
  });
});
