export type BudgetModel = 'forecast' | 'envelope';

export type BudgetBarState = 'under' | 'near' | 'over';

export type CategoryBudget = {
  categorySlug: string;
  /** Monthly assigned cap (forecast) or envelope (every dollar a job). */
  assigned: number;
  spent: number;
  committed?: number;
  /** Envelope only: leftover (can be negative) carried into this month. */
  rolledIn?: number;
};

export type BudgetBar = CategoryBudget & {
  projectedSpent: number;
  remaining: number;
  projectedRemaining: number;
  ratio: number;
  projectedRatio: number;
  state: BudgetBarState;
};

function stateFor(ratio: number): BudgetBarState {
  if (ratio > 1) return 'over';
  if (ratio >= 0.85) return 'near';
  return 'under';
}

/**
 * Forecast (Monarch/Simplifi): category cap vs actual, leftover dies at month end.
 * Envelope (YNAB): assigned + rolled leftover; overspend (negative) rolls forward.
 */
export function evaluateBudget(model: BudgetModel, rows: CategoryBudget[]): BudgetBar[] {
  return rows.map((row) => {
    const available = model === 'envelope' ? row.assigned + (row.rolledIn ?? 0) : row.assigned;
    const committed = row.committed ?? 0;
    const projectedSpent = row.spent + committed;
    const remaining = available - row.spent;
    const projectedRemaining = available - projectedSpent;
    const ratio = available === 0 ? (row.spent > 0 ? Infinity : 0) : row.spent / available;
    const projectedRatio =
      available === 0 ? (projectedSpent > 0 ? Infinity : 0) : projectedSpent / available;
    return {
      ...row,
      committed,
      projectedSpent,
      remaining,
      projectedRemaining,
      ratio: Number.isFinite(ratio) ? ratio : 99,
      projectedRatio: Number.isFinite(projectedRatio) ? projectedRatio : 99,
      state: stateFor(Number.isFinite(projectedRatio) ? projectedRatio : 99),
    };
  });
}

export function safeToSpend(bars: BudgetBar[], unassignedIncome: number): number {
  const leftover = bars.reduce((s, b) => s + Math.max(0, b.remaining), 0);
  return unassignedIncome + leftover;
}

export function nextEnvelopeRollover(bar: BudgetBar): number {
  return bar.remaining;
}
