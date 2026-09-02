import { dollarsToCents } from './cents';

export type ContributionHit = {
  transactionId: string;
  amountCents: number;
  matchRule: string;
  confidence: number;
};

/**
 * Detect deposits into the goal's funding account. Never user-typed.
 */
export function detectGoalContributions(
  fundingAccountId: string | null,
  txns: Array<{
    id: string;
    accountId: string | null;
    amount: number;
    isTransfer?: boolean;
  }>,
): ContributionHit[] {
  if (!fundingAccountId) return [];
  const hits: ContributionHit[] = [];
  for (const t of txns) {
    if (t.accountId !== fundingAccountId) continue;
    const cents = dollarsToCents(t.amount);
    if (cents <= 0) continue;
    hits.push({
      transactionId: t.id,
      amountCents: cents,
      matchRule: t.isTransfer ? 'transfer_to_funding_account' : 'deposit_to_funding_account',
      confidence: t.isTransfer ? 90 : 75,
    });
  }
  return hits;
}
