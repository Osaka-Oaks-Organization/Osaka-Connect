import { sql } from './db';
import { classifyLine, rememberOverride, type CategoryRuleSpec } from '@/domain/pf';
import { detectRecurring } from '@/domain/pf/recurring';
import { merchantNorm } from '@/domain/insights/subscriptions';
import { evaluateBudget, type BudgetModel } from '@/domain/pf/budget';
import {
  projectRecurringExpenses,
  type SubscriptionCadence,
  type TrackedRecurringExpense,
} from '@/domain/pf/subscriptions';
import { netWorthFromAccounts } from '@/domain/pf/net-worth';

export function isMissingRelation(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /relation .+ does not exist/i.test(msg) || /42P01/.test(msg);
}

export function isMissingColumn(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /column .+ does not exist/i.test(msg) || /42703/.test(msg);
}

function num(v: unknown): number {
  return Number(v ?? 0);
}

export type PfAccount = {
  id: string;
  person_id: string;
  name: string;
  institution: string;
  type: 'depository' | 'credit' | 'loan' | 'investment';
  subtype: string | null;
  current_bal: string;
  available_bal: string | null;
  is_manual: boolean;
};

export type PfTxn = {
  id: string;
  person_id: string;
  account_id: string | null;
  provider_txn_id: string | null;
  posted_date: string;
  amount: string;
  merchant_raw: string | null;
  merchant_clean: string | null;
  category_slug: string;
  category_source: string;
  is_transfer: boolean;
  is_recurring: boolean;
  notes: string | null;
};

export type PfRecurringExpense = TrackedRecurringExpense & {
  detectedSubscriptionId: string | null;
};

function monthBounds(now: Date) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const start = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const endDate = new Date(year, month + 1, 0);
  const end = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;
  return { start, end };
}

function mapRecurringExpense(row: Record<string, unknown>): PfRecurringExpense {
  return {
    id: String(row.id),
    detectedSubscriptionId: row.detected_subscription_id
      ? String(row.detected_subscription_id)
      : null,
    name: String(row.name),
    merchantNorm: row.merchant_norm ? String(row.merchant_norm) : null,
    categorySlug: String(row.category_slug),
    amount: num(row.amount),
    cadence: String(row.cadence) as SubscriptionCadence,
    nextDueDate: String(row.next_due_date).slice(0, 10),
    source: String(row.source) as PfRecurringExpense['source'],
    status: String(row.status) as PfRecurringExpense['status'],
    notes: row.notes ? String(row.notes) : null,
  };
}

export async function listAccounts(personId: string): Promise<PfAccount[]> {
  const rows = await sql`
    SELECT * FROM pf_accounts WHERE person_id = ${personId} ORDER BY name
  `;
  return rows as PfAccount[];
}

export async function createAccount(
  personId: string,
  input: {
    name: string;
    type: PfAccount['type'];
    institution?: string;
    subtype?: string;
    current_bal?: number;
  }
): Promise<PfAccount> {
  const rows = await sql`
    INSERT INTO pf_accounts (person_id, name, type, institution, subtype, current_bal, is_manual)
    VALUES (
      ${personId},
      ${input.name},
      ${input.type},
      ${input.institution ?? 'Manual'},
      ${input.subtype ?? null},
      ${input.current_bal ?? 0},
      true
    )
    RETURNING *
  `;
  return rows[0] as PfAccount;
}

export async function listTransactions(personId: string, limit = 200): Promise<PfTxn[]> {
  const rows = await sql`
    SELECT * FROM pf_transactions
    WHERE person_id = ${personId}
    ORDER BY posted_date DESC, created_at DESC
    LIMIT ${limit}
  `;
  return rows as PfTxn[];
}

async function loadRules(personId: string): Promise<CategoryRuleSpec[]> {
  const rows = await sql`
    SELECT id::text, priority, match, set
    FROM pf_category_rules WHERE person_id = ${personId}
    ORDER BY priority DESC
  `;
  return rows.map((r) => ({
    id: String(r.id),
    priority: Number(r.priority),
    match: (r.match ?? {}) as CategoryRuleSpec['match'],
    set: (r.set ?? {}) as CategoryRuleSpec['set'],
  }));
}

async function loadMemory(personId: string) {
  const rows = await sql`
    SELECT match_key, category_slug FROM pf_merchant_memory WHERE person_id = ${personId}
  `;
  return rows.map((r) => ({
    matchKey: String(r.match_key),
    categorySlug: String(r.category_slug),
  }));
}

export async function createTransaction(
  personId: string,
  input: {
    merchant_raw: string;
    amount: number;
    posted_date: string;
    account_id?: string | null;
    provider_txn_id?: string | null;
    provider_category?: string | null;
  }
): Promise<PfTxn> {
  let rules: CategoryRuleSpec[] = [];
  let memory: { matchKey: string; categorySlug: string }[] = [];
  try {
    [rules, memory] = await Promise.all([loadRules(personId), loadMemory(personId)]);
  } catch (err) {
    if (!isMissingRelation(err)) throw err;
  }
  const verdict = classifyLine(
    {
      merchantRaw: input.merchant_raw,
      amount: input.amount,
      providerCategorySlug: input.provider_category,
    },
    { userRules: rules, memory }
  );
  const values = {
    personId,
    accountId: input.account_id ?? null,
    providerId: input.provider_txn_id ?? null,
    posted: input.posted_date,
    amount: input.amount,
    raw: input.merchant_raw,
    clean: verdict.merchantClean,
    slug: verdict.categorySlug,
    source: verdict.categorySource,
    transfer: verdict.isTransfer,
    norm: merchantNorm(input.merchant_raw || verdict.merchantClean),
  };
  if (input.provider_txn_id) {
    const rows = await sql`
      INSERT INTO pf_transactions (
        person_id, account_id, provider_txn_id, posted_date, amount,
        merchant_raw, merchant_clean, merchant_norm, category_slug, category_source, is_transfer
      ) VALUES (
        ${values.personId}, ${values.accountId}, ${values.providerId}, ${values.posted},
        ${values.amount}, ${values.raw}, ${values.clean}, ${values.norm}, ${values.slug}, ${values.source}, ${values.transfer}
      )
      ON CONFLICT (person_id, provider_txn_id)
      DO UPDATE SET merchant_raw = EXCLUDED.merchant_raw
      RETURNING *
    `;
    return rows[0] as PfTxn;
  }
  const rows = await sql`
    INSERT INTO pf_transactions (
      person_id, account_id, posted_date, amount,
      merchant_raw, merchant_clean, merchant_norm, category_slug, category_source, is_transfer
    ) VALUES (
      ${values.personId}, ${values.accountId}, ${values.posted},
      ${values.amount}, ${values.raw}, ${values.clean}, ${values.norm}, ${values.slug}, ${values.source}, ${values.transfer}
    )
    RETURNING *
  `;
  return rows[0] as PfTxn;
}

export async function recategorize(
  personId: string,
  txnId: string,
  categorySlug: string
): Promise<PfTxn | null> {
  const rows = await sql`
    UPDATE pf_transactions
    SET category_slug = ${categorySlug},
        category_source = 'user',
        is_transfer = ${categorySlug === 'internal_transfer'}
    WHERE id = ${txnId} AND person_id = ${personId}
    RETURNING *
  `;
  const txn = rows[0] as PfTxn | undefined;
  if (!txn) return null;
  const mem = rememberOverride(txn.merchant_raw || txn.merchant_clean || '', categorySlug);
  await sql`
    INSERT INTO pf_merchant_memory (person_id, match_key, category_slug, updated_at)
    VALUES (${personId}, ${mem.matchKey}, ${categorySlug}, now())
    ON CONFLICT (person_id, match_key)
    DO UPDATE SET category_slug = EXCLUDED.category_slug, updated_at = now()
  `;
  return txn;
}

export async function listBudgets(personId: string, month: string) {
  return sql`
    SELECT * FROM pf_budgets WHERE person_id = ${personId} AND month = ${month}::date
  `;
}

export async function upsertBudget(
  personId: string,
  input: { category_slug: string; assigned: number; model: BudgetModel; month: string }
) {
  const rows = await sql`
    INSERT INTO pf_budgets (person_id, category_slug, assigned, model, month)
    VALUES (${personId}, ${input.category_slug}, ${input.assigned}, ${input.model}, ${input.month}::date)
    ON CONFLICT (person_id, category_slug, month)
    DO UPDATE SET assigned = EXCLUDED.assigned, model = EXCLUDED.model
    RETURNING *
  `;
  return rows[0];
}

export async function listRecurringExpenses(personId: string): Promise<PfRecurringExpense[]> {
  const rows = await sql`
    SELECT *
    FROM pf_recurring_expenses
    WHERE person_id = ${personId}
    ORDER BY next_due_date, name
  `;
  return (rows as Array<Record<string, unknown>>).map(mapRecurringExpense);
}

export async function createRecurringExpense(
  personId: string,
  input: {
    name: string;
    category_slug: string;
    amount: number;
    cadence: SubscriptionCadence;
    next_due_date: string;
    notes?: string | null;
  }
): Promise<PfRecurringExpense> {
  const rows = await sql`
    INSERT INTO pf_recurring_expenses (
      person_id, source, name, category_slug, amount, cadence, next_due_date, status, notes
    ) VALUES (
      ${personId}, 'manual', ${input.name}, ${input.category_slug}, ${input.amount}, ${input.cadence},
      ${input.next_due_date}::date, 'active', ${input.notes ?? null}
    )
    RETURNING *
  `;
  return mapRecurringExpense(rows[0] as Record<string, unknown>);
}

export async function upsertRecurringExpenseFromDetected(
  personId: string,
  input: {
    detected_subscription_id: string;
    merchant_norm: string;
    amount: number;
    cadence: SubscriptionCadence;
    next_due_date: string;
    status: 'active' | 'lapsed';
  }
): Promise<PfRecurringExpense> {
  const rows = await sql`
    INSERT INTO pf_recurring_expenses (
      person_id, detected_subscription_id, source, name, merchant_norm, category_slug,
      amount, cadence, next_due_date, status
    ) VALUES (
      ${personId}, ${input.detected_subscription_id}, 'detected', ${input.merchant_norm},
      ${input.merchant_norm}, 'subscriptions', ${input.amount}, ${input.cadence},
      ${input.next_due_date}::date, ${input.status}
    )
    ON CONFLICT (detected_subscription_id)
    DO UPDATE SET
      name = EXCLUDED.name,
      merchant_norm = EXCLUDED.merchant_norm,
      amount = EXCLUDED.amount,
      cadence = EXCLUDED.cadence,
      next_due_date = EXCLUDED.next_due_date,
      status = EXCLUDED.status,
      updated_at = now()
    RETURNING *
  `;
  return mapRecurringExpense(rows[0] as Record<string, unknown>);
}

export async function listGoals(personId: string) {
  return sql`SELECT * FROM pf_goals WHERE person_id = ${personId} ORDER BY target_date`;
}

export async function createGoal(
  personId: string,
  input: { name: string; target_amount: number; target_date: string; account_id?: string | null }
) {
  const targetCents = Math.round(input.target_amount * 100);
  try {
    const rows = await sql`
      INSERT INTO pf_goals (person_id, name, target_amount, target_cents, target_date, account_id, status)
      VALUES (
        ${personId}, ${input.name}, ${input.target_amount}, ${targetCents},
        ${input.target_date}, ${input.account_id ?? null}, 'active'
      )
      RETURNING *
    `;
    return rows[0];
  } catch (err) {
    if (!isMissingColumn(err) && !isMissingRelation(err)) throw err;
    const rows = await sql`
      INSERT INTO pf_goals (person_id, name, target_amount, target_date, account_id)
      VALUES (${personId}, ${input.name}, ${input.target_amount}, ${input.target_date}, ${input.account_id ?? null})
      RETURNING *
    `;
    return rows[0];
  }
}

export async function createTicket(
  personId: string,
  input: { merchant: string; amount?: number; notes?: string }
) {
  const rows = await sql`
    INSERT INTO pf_work_tickets (person_id, merchant, amount, notes)
    VALUES (${personId}, ${input.merchant}, ${input.amount ?? null}, ${input.notes ?? null})
    RETURNING *
  `;
  return rows[0];
}

export async function snapshotNetWorth(personId: string) {
  const accounts = await listAccounts(personId);
  const net = netWorthFromAccounts(
    accounts.map((a) => ({ type: a.type, currentBal: num(a.current_bal) }))
  );
  const today = new Date().toISOString().slice(0, 10);
  await sql`
    INSERT INTO pf_net_worth_snapshots (person_id, snapped_on, net)
    VALUES (${personId}, ${today}::date, ${net})
    ON CONFLICT (person_id, snapped_on) DO UPDATE SET net = EXCLUDED.net
  `;
  return { net, snapped_on: today };
}

export async function overview(personId: string) {
  const [accounts, txns, goals, tickets] = await Promise.all([
    listAccounts(personId),
    listTransactions(personId, 500),
    listGoals(personId),
    sql`SELECT * FROM pf_work_tickets WHERE person_id = ${personId} AND status = 'open'`,
  ]);

  const now = new Date();
  const { start: monthStart, end: monthEnd } = monthBounds(now);
  const budgets = await listBudgets(personId, monthStart);

  let recurringExpenses: PfRecurringExpense[] = [];
  try {
    recurringExpenses = await listRecurringExpenses(personId);
  } catch (err) {
    if (!isMissingRelation(err) && !isMissingColumn(err)) throw err;
  }

  const monthTxns = txns.filter(
    (t) => String(t.posted_date).slice(0, 7) === monthStart.slice(0, 7) && !t.is_transfer
  );
  const spentByCat: Record<string, number> = {};
  for (const t of monthTxns) {
    if (num(t.amount) >= 0) continue;
    spentByCat[t.category_slug] = (spentByCat[t.category_slug] ?? 0) + Math.abs(num(t.amount));
  }

  const recurringProjection = projectRecurringExpenses(recurringExpenses, monthStart, monthEnd);
  const model = (budgets[0]?.model as BudgetModel) || 'forecast';
  const budgetRows = new Map<string, { assigned: number; rolledIn: number }>();
  for (const budget of budgets as Array<Record<string, unknown>>) {
    budgetRows.set(String(budget.category_slug), {
      assigned: num(budget.assigned),
      rolledIn: num(budget.rolled_in),
    });
  }
  for (const categorySlug of Object.keys(spentByCat)) {
    if (!budgetRows.has(categorySlug)) budgetRows.set(categorySlug, { assigned: 0, rolledIn: 0 });
  }
  for (const categorySlug of Object.keys(recurringProjection.byCategory)) {
    if (!budgetRows.has(categorySlug)) budgetRows.set(categorySlug, { assigned: 0, rolledIn: 0 });
  }
  const bars = evaluateBudget(
    model,
    [...budgetRows.entries()].map(([categorySlug, budget]) => ({
      categorySlug,
      assigned: budget.assigned,
      spent: spentByCat[categorySlug] ?? 0,
      committed: recurringProjection.byCategory[categorySlug] ?? 0,
      rolledIn: budget.rolledIn,
    }))
  );

  const recurring = detectRecurring(
    txns.map((t) => ({
      id: t.id,
      merchantClean: t.merchant_clean || t.merchant_raw || 'Unknown',
      merchantRaw: t.merchant_raw ?? undefined,
      postedDate: String(t.posted_date).slice(0, 10),
      amount: num(t.amount),
      isTransfer: t.is_transfer,
    }))
  );

  const net = netWorthFromAccounts(
    accounts.map((a) => ({ type: a.type, currentBal: num(a.current_bal) }))
  );

  const income = monthTxns.filter((t) => num(t.amount) > 0).reduce((s, t) => s + num(t.amount), 0);
  const expense = monthTxns
    .filter((t) => num(t.amount) < 0)
    .reduce((s, t) => s + Math.abs(num(t.amount)), 0);
  const plannedRecurring = recurringProjection.total;
  const projectedExpense = expense + plannedRecurring;

  return {
    netWorth: net,
    month: {
      income,
      expense,
      net: income - expense,
      plannedRecurring,
      projectedExpense,
      projectedNet: income - projectedExpense,
    },
    bars: bars.slice(0, 5),
    recurringCount: recurringExpenses.filter((item) => item.status === 'active').length,
    recurring,
    recurringItems: recurringExpenses,
    recurringUpcoming: recurringProjection.charges.slice(0, 8),
    recent: txns.slice(0, 8),
    goals,
    openTickets: tickets.length,
    accounts,
  };
}
