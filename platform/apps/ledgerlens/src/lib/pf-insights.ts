import { sql } from './db';
import { isMissingColumn, isMissingRelation, listAccounts, listGoals, listTransactions } from './pf-db';
import { dollarsToCents } from '@/domain/insights/cents';
import { detectGoalContributions } from '@/domain/insights/contributions';
import {
  buildMatrixPeriods,
  evaluateInsights,
  projectGoal,
  type InsightResult,
} from '@/domain/insights/evaluate';
import { netWorthFromAccounts } from '@/domain/pf/net-worth';
import { detectAndStoreSubscriptions } from '@/lib/pf-subscriptions';

export { isMissingColumn };

function num(v: unknown): number {
  return Number(v ?? 0);
}

function liquidCentsFromAccounts(
  accounts: Awaited<ReturnType<typeof listAccounts>>,
): number {
  return dollarsToCents(
    accounts
      .filter((a) => a.type === 'depository')
      .reduce((s, a) => s + num(a.current_bal), 0),
  );
}

export async function evaluateAndStoreInsights(personId: string): Promise<{
  insights: InsightResult[];
  suppressions: { ruleKey: string; reason: string }[];
  missingSchema?: boolean;
}> {
  const [accounts, txns] = await Promise.all([
    listAccounts(personId),
    listTransactions(personId, 800),
  ]);
  const liquid = liquidCentsFromAccounts(accounts);
  const periods = buildMatrixPeriods(
    txns.map((t) => ({
      id: t.id,
      postedDate: String(t.posted_date).slice(0, 10),
      amount: num(t.amount),
      isTransfer: t.is_transfer,
    })),
    liquid,
  );
  const evaluated = evaluateInsights(periods, liquid);

  try {
    await persistMatrix(personId, periods);
    await persistInsights(personId, evaluated.insights);
    await persistSuppressions(personId, evaluated.suppressions);
    await detectAndStoreContributions(personId);
    await closePastDueGoals(personId, accounts, txns);
    await detectAndStoreSubscriptions(personId);
  } catch (err) {
    if (isMissingRelation(err) || isMissingColumn(err)) {
      return { ...evaluated, missingSchema: true };
    }
    throw err;
  }

  return evaluated;
}

async function persistMatrix(
  personId: string,
  periods: ReturnType<typeof buildMatrixPeriods>,
) {
  for (const p of periods) {
    await sql`
      INSERT INTO pf_matrix_periods (
        person_id, period_start, period_end, inflow_cents, outflow_cents,
        liquid_end_cents, continuity_ok, refreshed_at
      ) VALUES (
        ${personId}, ${p.periodStart}::date, ${p.periodEnd}::date,
        ${p.inflowCents}, ${p.outflowCents}, ${p.liquidEndCents},
        ${p.continuityOk}, now()
      )
      ON CONFLICT (person_id, period_end) DO UPDATE SET
        period_start = EXCLUDED.period_start,
        inflow_cents = EXCLUDED.inflow_cents,
        outflow_cents = EXCLUDED.outflow_cents,
        liquid_end_cents = EXCLUDED.liquid_end_cents,
        continuity_ok = EXCLUDED.continuity_ok,
        refreshed_at = now()
    `;
  }
}

async function persistInsights(personId: string, insights: InsightResult[]) {
  for (const insight of insights) {
    const rows = await sql`
      INSERT INTO pf_insight_instances (
        person_id, rule_key, period_start, period_end, severity, facts
      ) VALUES (
        ${personId}, ${insight.ruleKey}, ${insight.periodStart}::date,
        ${insight.periodEnd}::date, ${insight.severity}, ${JSON.stringify(insight.facts)}::jsonb
      )
      ON CONFLICT (person_id, rule_key, period_end) DO UPDATE SET
        facts = EXCLUDED.facts,
        severity = EXCLUDED.severity,
        period_start = EXCLUDED.period_start,
        generated_at = now()
      WHERE pf_insight_instances.dismissed_at IS NULL
      RETURNING id
    `;
    const id = rows[0]?.id;
    if (!id) continue;
    await sql`DELETE FROM pf_insight_evidence WHERE insight_id = ${id}`;
    for (const ev of insight.evidence) {
      await sql`
        INSERT INTO pf_insight_evidence (insight_id, source_table, source_id)
        VALUES (${id}, ${ev.sourceTable}, ${ev.sourceId})
        ON CONFLICT DO NOTHING
      `;
    }
  }
}

async function persistSuppressions(
  personId: string,
  suppressions: { ruleKey: string; reason: string; details: Record<string, string | number | boolean | null> }[],
) {
  for (const s of suppressions) {
    await sql`
      INSERT INTO pf_insight_suppressions (person_id, rule_key, reason, details)
      VALUES (${personId}, ${s.ruleKey}, ${s.reason}, ${JSON.stringify(s.details)}::jsonb)
    `;
  }
}

async function detectAndStoreContributions(personId: string) {
  const [goals, txns] = await Promise.all([listGoals(personId), listTransactions(personId, 800)]);
  for (const g of goals as Array<Record<string, unknown>>) {
    const hits = detectGoalContributions(
      g.account_id ? String(g.account_id) : null,
      txns.map((t) => ({
        id: t.id,
        accountId: t.account_id,
        amount: num(t.amount),
        isTransfer: t.is_transfer,
      })),
    );
    for (const hit of hits) {
      await sql`
        INSERT INTO pf_goal_contributions (
          goal_id, transaction_id, amount_cents, match_rule, confidence
        ) VALUES (
          ${String(g.id)}, ${hit.transactionId}, ${hit.amountCents},
          ${hit.matchRule}, ${hit.confidence}
        )
        ON CONFLICT (goal_id, transaction_id) DO NOTHING
      `;
    }
  }
}

async function closePastDueGoals(
  personId: string,
  accounts: Awaited<ReturnType<typeof listAccounts>>,
  txns: Awaited<ReturnType<typeof listTransactions>>,
) {
  const goals = await listGoals(personId);
  const byId = Object.fromEntries(accounts.map((a) => [a.id, a]));
  for (const g of goals as Array<Record<string, unknown>>) {
    const acct = g.account_id ? byId[String(g.account_id)] : undefined;
    const contrib = detectGoalContributions(
      g.account_id ? String(g.account_id) : null,
      txns.map((t) => ({
        id: t.id,
        accountId: t.account_id,
        amount: num(t.amount),
        isTransfer: t.is_transfer,
      })),
    );
    const savedFromLedger = contrib.reduce((s, h) => s + h.amountCents, 0);
    const savedFromAccount = acct ? dollarsToCents(num(acct.current_bal)) : 0;
    const saved = Math.max(savedFromLedger, savedFromAccount);
    const target = g.target_cents != null ? num(g.target_cents) : dollarsToCents(num(g.target_amount));
    const projection = projectGoal({
      targetCents: target,
      savedCents: saved,
      targetDate: String(g.target_date).slice(0, 10),
    });
    if (projection.status === 'active') continue;
    await sql`
      UPDATE pf_goals SET status = ${projection.status}
      WHERE id = ${String(g.id)} AND person_id = ${personId} AND status = 'active'
    `;
  }
}

export async function listActiveInsights(personId: string) {
  return sql`
    SELECT i.*, COALESCE(
      (
        SELECT json_agg(json_build_object('sourceTable', e.source_table, 'sourceId', e.source_id))
        FROM pf_insight_evidence e WHERE e.insight_id = i.id
      ),
      '[]'::json
    ) AS evidence
    FROM pf_insight_instances i
    WHERE i.person_id = ${personId} AND i.dismissed_at IS NULL
    ORDER BY i.period_end DESC, i.generated_at DESC
  `;
}

export async function dismissInsight(personId: string, insightId: string) {
  const rows = await sql`
    UPDATE pf_insight_instances
    SET dismissed_at = now()
    WHERE id = ${insightId} AND person_id = ${personId} AND dismissed_at IS NULL
    RETURNING id
  `;
  return rows[0] ?? null;
}

export async function enrichGoals(personId: string) {
  const [goals, accounts, txns] = await Promise.all([
    listGoals(personId),
    listAccounts(personId),
    listTransactions(personId, 800),
  ]);
  const byId = Object.fromEntries(accounts.map((a) => [a.id, a]));
  return (goals as Array<Record<string, unknown>>).map((g) => {
    const acct = g.account_id ? byId[String(g.account_id)] : undefined;
    const hits = detectGoalContributions(
      g.account_id ? String(g.account_id) : null,
      txns.map((t) => ({
        id: t.id,
        accountId: t.account_id,
        amount: num(t.amount),
        isTransfer: t.is_transfer,
      })),
    );
    const savedFromLedger = hits.reduce((s, h) => s + h.amountCents, 0);
    const savedFromAccount = acct ? dollarsToCents(num(acct.current_bal)) : 0;
    const savedCents = Math.max(savedFromLedger, savedFromAccount);
    const targetCents =
      g.target_cents != null ? num(g.target_cents) : dollarsToCents(num(g.target_amount));
    const projection = projectGoal({
      targetCents,
      savedCents,
      targetDate: String(g.target_date).slice(0, 10),
    });
    return {
      ...g,
      target_cents: targetCents,
      projection,
      contributions: hits,
      netWorth: netWorthFromAccounts(
        accounts.map((a) => ({ type: a.type, currentBal: num(a.current_bal) })),
      ),
    };
  });
}
