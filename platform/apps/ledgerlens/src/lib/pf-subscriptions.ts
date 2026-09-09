import { sql } from './db';
import {
  isMissingColumn,
  isMissingRelation,
  listTransactions,
  upsertRecurringExpenseFromDetected,
} from './pf-db';
import { dollarsToCents } from '@/domain/insights/cents';
import { centsToUsd } from '@/engine/money';
import {
  detectSubscriptions,
  merchantNorm,
  type DetectedSubscription,
} from '@/domain/insights/subscriptions';
import { renderInsightTemplate, SUBSCRIPTION_PRICE_INCREASE } from '@/domain/insights/rules';

function num(v: unknown): number {
  return Number(v ?? 0);
}

export async function detectAndStoreSubscriptions(personId: string): Promise<{
  subscriptions: DetectedSubscription[];
  priceInsights: Array<{ message: string; merchantNorm: string }>;
  missingSchema?: boolean;
}> {
  const txns = await listTransactions(personId, 800);
  const detected = detectSubscriptions(
    txns
      .filter((t) => !t.is_transfer)
      .map((t) => ({
        id: t.id,
        postedDate: String(t.posted_date).slice(0, 10),
        amountCents: dollarsToCents(num(t.amount)),
        description: t.merchant_raw || t.merchant_clean || '',
      }))
  );

  try {
    for (const sub of detected) {
      const rows = await sql`
        INSERT INTO pf_detected_subscriptions (
          person_id, merchant_norm, cadence, amount_type, typical_cents, last_cents,
          confidence, status, first_seen, last_seen, next_expected
        ) VALUES (
          ${personId}, ${sub.merchantNorm}, ${sub.cadence}, ${sub.amountType},
          ${sub.typicalCents}, ${sub.lastCents}, ${sub.confidence}, ${sub.status},
          ${sub.firstSeen}::date, ${sub.lastSeen}::date, ${sub.nextExpected}::date
        )
        ON CONFLICT (person_id, merchant_norm) DO UPDATE SET
          cadence = EXCLUDED.cadence,
          amount_type = EXCLUDED.amount_type,
          typical_cents = EXCLUDED.typical_cents,
          last_cents = EXCLUDED.last_cents,
          confidence = EXCLUDED.confidence,
          status = EXCLUDED.status,
          last_seen = EXCLUDED.last_seen,
          next_expected = EXCLUDED.next_expected
        RETURNING id
      `;
      const id = rows[0]?.id;
      if (!id) continue;
      await upsertRecurringExpenseFromDetected(personId, {
        detected_subscription_id: String(id),
        merchant_norm: sub.merchantNorm,
        amount: sub.lastCents / 100,
        cadence: sub.cadence,
        next_due_date: sub.nextExpected,
        status: sub.status,
      });
      for (const txnId of sub.txnIds) {
        await sql`
          INSERT INTO pf_subscription_occurrences (subscription_id, transaction_id)
          VALUES (${id}, ${txnId})
          ON CONFLICT DO NOTHING
        `;
      }
    }
  } catch (err) {
    if (isMissingRelation(err) || isMissingColumn(err)) {
      return {
        subscriptions: detected,
        priceInsights: priceInsights(detected),
        missingSchema: true,
      };
    }
    throw err;
  }

  return { subscriptions: detected, priceInsights: priceInsights(detected) };
}

function priceInsights(detected: DetectedSubscription[]) {
  return detected
    .filter((s) => s.priceIncreased)
    .map((s) => ({
      merchantNorm: s.merchantNorm,
      message: renderInsightTemplate(SUBSCRIPTION_PRICE_INCREASE.template, {
        merchant_norm: s.merchantNorm,
        typical_display: centsToUsd(s.typicalCents),
        last_display: centsToUsd(s.lastCents),
      }),
    }));
}

export function normalizeMerchantForStore(raw: string | null, clean: string | null): string {
  return merchantNorm(raw || clean || '');
}
