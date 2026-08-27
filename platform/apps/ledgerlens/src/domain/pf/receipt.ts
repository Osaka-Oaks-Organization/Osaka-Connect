export type MatchableTxn = {
  id: string;
  postedDate: string;
  amount: number;
  merchantClean?: string;
};

export type ReceiptDraft = {
  total: number;
  date: string;
  merchantHint?: string;
};

function daysApart(a: string, b: string): number {
  const ms =
    new Date(`${a}T00:00:00Z`).getTime() - new Date(`${b}T00:00:00Z`).getTime();
  return Math.abs(ms) / 86400000;
}

/**
 * OCR line-items are a separate step. Matching a receipt to a bank row:
 * amount + date window (default ±3 days). Optional merchant hint.
 */
export function matchReceiptToTransaction(
  receipt: ReceiptDraft,
  txns: MatchableTxn[],
  windowDays = 3,
): MatchableTxn | null {
  const target = Math.abs(receipt.total);
  const hint = receipt.merchantHint?.toLowerCase();
  let best: MatchableTxn | null = null;
  let bestScore = Infinity;
  for (const t of txns) {
    if (daysApart(t.postedDate, receipt.date) > windowDays) continue;
    const delta = Math.abs(Math.abs(t.amount) - target);
    if (delta > 0.02 && delta / Math.max(target, 0.01) > 0.02) continue;
    let score = delta + daysApart(t.postedDate, receipt.date);
    if (hint && t.merchantClean?.toLowerCase().includes(hint)) score -= 1;
    if (score < bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}
