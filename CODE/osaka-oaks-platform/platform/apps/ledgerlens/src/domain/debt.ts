/**
 * Debt amortization, actuarial payment schedule, and payoff strategies.
 * Avalanche = highest APR first; snowball = lowest balance first.
 */

export type DebtAccount = {
  id: string;
  name: string;
  balance: number;
  /** Annual percentage rate, e.g. 19.99 for 19.99% */
  aprAnnual: number;
  minPayment: number;
  sourceDoc?: string;
};

export type AmortizationRow = {
  period: number;
  payment: number;
  interest: number;
  principal: number;
  balance: number;
};

export type PayoffStrategy = 'avalanche' | 'snowball';

export type PayoffMonth = {
  month: number;
  interestPaid: number;
  principalPaid: number;
  remaining: number;
  focusId: string | null;
};

export type PayoffResult = {
  strategy: PayoffStrategy;
  order: string[];
  months: number;
  totalInterest: number;
  totalPaid: number;
  schedule: PayoffMonth[];
};

function roundCents(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function monthlyRate(aprAnnual: number): number {
  return Math.max(0, aprAnnual) / 100 / 12;
}

/** Fixed monthly payment that amortizes `balance` over `n` months at APR. */
export function paymentForTerm(
  balance: number,
  aprAnnual: number,
  months: number,
): number {
  if (balance <= 0 || months <= 0) return 0;
  const r = monthlyRate(aprAnnual);
  if (r === 0) return roundCents(balance / months);
  const factor = Math.pow(1 + r, months);
  return roundCents((balance * r * factor) / (factor - 1));
}

export function buildAmortizationSchedule(
  balance: number,
  aprAnnual: number,
  payment: number,
  maxPeriods = 600,
): AmortizationRow[] {
  let remaining = roundCents(Math.max(0, balance));
  const r = monthlyRate(aprAnnual);
  const pay = roundCents(Math.max(0, payment));
  const rows: AmortizationRow[] = [];

  if (remaining <= 0 || pay <= 0) return rows;

  for (let period = 1; period <= maxPeriods && remaining > 0.005; period++) {
    const interest = roundCents(remaining * r);
    let due = pay;
    if (due < interest && remaining > interest) {
      // Payment too small to cover interest — still record one interest-heavy row then stop.
      due = roundCents(interest + 0.01);
    }
    let principal = roundCents(due - interest);
    if (principal > remaining) {
      principal = remaining;
      due = roundCents(principal + interest);
    }
    remaining = roundCents(remaining - principal);
    rows.push({
      period,
      payment: due,
      interest,
      principal,
      balance: Math.max(0, remaining),
    });
    if (remaining <= 0) break;
    // Guard: payment never reduces principal
    if (principal <= 0 && interest >= due) break;
  }

  return rows;
}

export function monthsToPayoff(
  balance: number,
  aprAnnual: number,
  payment: number,
): number | null {
  const rows = buildAmortizationSchedule(balance, aprAnnual, payment);
  if (!rows.length) return null;
  if (rows[rows.length - 1].balance > 0.005) return null;
  return rows.length;
}

export function orderDebts(
  accounts: DebtAccount[],
  strategy: PayoffStrategy,
): DebtAccount[] {
  const copy = accounts
    .filter((a) => a.balance > 0)
    .map((a) => ({ ...a }));
  if (strategy === 'avalanche') {
    copy.sort(
      (a, b) =>
        b.aprAnnual - a.aprAnnual || a.balance - b.balance || a.name.localeCompare(b.name),
    );
  } else {
    copy.sort(
      (a, b) =>
        a.balance - b.balance || b.aprAnnual - a.aprAnnual || a.name.localeCompare(b.name),
    );
  }
  return copy;
}

/**
 * Simulate multi-debt payoff with minimums + extra applied to the focus debt.
 */
export function simulatePayoffStrategy(
  accounts: DebtAccount[],
  extraMonthly: number,
  strategy: PayoffStrategy,
  maxMonths = 600,
): PayoffResult {
  const working = accounts
    .filter((a) => a.balance > 0.005)
    .map((a) => ({
      ...a,
      balance: roundCents(a.balance),
      minPayment: roundCents(Math.max(0, a.minPayment)),
    }));

  const order = orderDebts(working, strategy).map((a) => a.id);
  const schedule: PayoffMonth[] = [];
  let totalInterest = 0;
  let totalPaid = 0;
  let month = 0;

  while (month < maxMonths && working.some((a) => a.balance > 0.005)) {
    month += 1;
    const focusId =
      orderDebts(working.filter((a) => a.balance > 0.005), strategy)[0]?.id ??
      null;

    let interestPaid = 0;
    let principalPaid = 0;
    let monthPaid = 0;

    // Accrue interest + apply minimums
    for (const acct of working) {
      if (acct.balance <= 0.005) continue;
      const interest = roundCents(acct.balance * monthlyRate(acct.aprAnnual));
      acct.balance = roundCents(acct.balance + interest);
      interestPaid = roundCents(interestPaid + interest);
      totalInterest = roundCents(totalInterest + interest);

      let pay = Math.min(acct.minPayment, acct.balance);
      acct.balance = roundCents(acct.balance - pay);
      principalPaid = roundCents(principalPaid + Math.max(0, pay - interest));
      monthPaid = roundCents(monthPaid + pay);
    }

    // Apply extra (+ freed minimums) to focus debt
    let extraPool = roundCents(Math.max(0, extraMonthly));
    for (const acct of working) {
      if (acct.balance <= 0.005) {
        // freed min payment already not paid this month; add next months via pool growth
        continue;
      }
    }
    // Freed minimums from paid-off accounts
    const activeMins = working
      .filter((a) => a.balance > 0.005)
      .reduce((s, a) => s + a.minPayment, 0);
    const allMins = accounts.reduce((s, a) => s + Math.max(0, a.minPayment), 0);
    const freed = roundCents(Math.max(0, allMins - activeMins));
    extraPool = roundCents(extraPool + freed);

    if (focusId && extraPool > 0) {
      const focus = working.find((a) => a.id === focusId);
      if (focus && focus.balance > 0.005) {
        const pay = Math.min(extraPool, focus.balance);
        focus.balance = roundCents(focus.balance - pay);
        principalPaid = roundCents(principalPaid + pay);
        monthPaid = roundCents(monthPaid + pay);
      }
    }

    totalPaid = roundCents(totalPaid + monthPaid);
    const remaining = roundCents(
      working.reduce((s, a) => s + Math.max(0, a.balance), 0),
    );

    schedule.push({
      month,
      interestPaid,
      principalPaid,
      remaining,
      focusId,
    });

    if (remaining <= 0.005) break;
  }

  return {
    strategy,
    order,
    months: month,
    totalInterest,
    totalPaid,
    schedule,
  };
}

/** Draft a debt account from OCR balance + APR hits. */
export function draftDebtFromOcr(input: {
  name: string;
  balance: number;
  aprAnnual: number;
  minPayment?: number;
  sourceDoc?: string;
}): DebtAccount {
  const balance = roundCents(Math.abs(input.balance));
  const aprAnnual = Math.max(0, input.aprAnnual);
  const interestGuess = roundCents(balance * monthlyRate(aprAnnual));
  const minPayment =
    input.minPayment != null && input.minPayment > 0
      ? roundCents(input.minPayment)
      : roundCents(Math.max(25, interestGuess + balance * 0.01));

  return {
    id:
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `debt-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name: input.name.slice(0, 80) || 'Debt account',
    balance,
    aprAnnual,
    minPayment,
    sourceDoc: input.sourceDoc,
  };
}
