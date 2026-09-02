/** Savings-goal projection + ledger-detected contributions. Integer cents. */
import {
  monthsRemaining,
  requiredMonthlyCents,
  transitionGoalStatus,
} from './insight-math';

export type GoalProjection = {
  status: 'active' | 'met' | 'abandoned';
  savedCents: number;
  remainingCents: number;
  monthsRemaining: number;
  requiredCents: number | null;
};

export function projectGoal(input: {
  targetCents: number;
  savedCents: number;
  targetDate: Date;
  today?: Date;
}): GoalProjection {
  const today = input.today ?? new Date();
  const status = transitionGoalStatus({
    savedCents: input.savedCents,
    targetCents: input.targetCents,
    targetDate: input.targetDate,
    today,
  });
  const remaining = Math.max(input.targetCents - input.savedCents, 0);
  const months = monthsRemaining(today, input.targetDate);
  const required =
    status === 'active'
      ? requiredMonthlyCents(input.targetCents, input.savedCents, months)
      : null;
  return {
    status,
    savedCents: input.savedCents,
    remainingCents: remaining,
    monthsRemaining: months,
    requiredCents: required,
  };
}

export type LedgerTxn = {
  id: number;
  entityId?: number | null;
  descriptionNorm: string;
  amountCents: number;
  categoryKind?: string;
};

export type DetectedContribution = {
  transactionId: number;
  amountCents: number;
  matchRule: string;
  confidence: number;
};

const TRANSFER_HINTS = ['transfer', 'savings', 'to goal', 'deposit'];

export function detectContributions(input: {
  goalName: string;
  fundingEntityId?: number | null;
  transactions: LedgerTxn[];
}): DetectedContribution[] {
  const needle = input.goalName.toLowerCase().split(/\s+/).join(' ');
  const hits: DetectedContribution[] = [];
  const seen = new Set<number>();
  for (const txn of input.transactions) {
    if (seen.has(txn.id) || txn.amountCents === 0) continue;
    const desc = txn.descriptionNorm.toLowerCase();
    let matchRule: string | null = null;
    let confidence = 0;
    if (needle && desc.includes(needle)) {
      matchRule = 'goal_name_in_description';
      confidence = 90;
    } else if (
      input.fundingEntityId != null &&
      txn.entityId === input.fundingEntityId &&
      (TRANSFER_HINTS.some((h) => desc.includes(h)) || txn.categoryKind === 'transfer')
    ) {
      matchRule = 'funding_entity_transfer';
      confidence = 60;
    }
    if (!matchRule) continue;
    seen.add(txn.id);
    hits.push({
      transactionId: txn.id,
      amountCents: txn.amountCents,
      matchRule,
      confidence,
    });
  }
  return hits;
}

export function dollarsToCents(amount: number): number {
  return Math.round(amount * 100);
}
