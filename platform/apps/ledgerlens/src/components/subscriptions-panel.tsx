'use client';

import { useEffect, useState } from 'react';
import { centsToUsd } from '@/engine/money';
import { money } from '@/lib/money-format';
import type { DetectedSubscription } from '@/domain/insights/subscriptions';
import type { TrackedRecurringExpense } from '@/domain/pf/subscriptions';

export function SubscriptionsPanel() {
  const [subs, setSubs] = useState<DetectedSubscription[]>([]);
  const [tracked, setTracked] = useState<TrackedRecurringExpense[]>([]);
  const [insights, setInsights] = useState<Array<{ message: string; merchantNorm: string }>>([]);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    fetch('/api/pf/subscriptions')
      .then((r) => r.json())
      .then((j) => {
        setMissing(Boolean(j.missingSchema));
        setSubs(j.subscriptions ?? []);
        setTracked(j.tracked ?? []);
        setInsights(j.priceInsights ?? []);
      })
      .catch(() => undefined);
  }, []);

  if (missing) {
    return (
      <p className="text-muted-foreground text-sm">
        Run{' '}
        <code className="font-mono text-xs">./scripts/apply-schema.sh schema/005_layer0.sql</code>{' '}
        to store detected subscriptions and recurring bills.
      </p>
    );
  }
  if (tracked.length === 0 && subs.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Recurring charges show up after three outflows at a stable cadence, or you can add one on
        the Budget screen with an amount and next due date.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {tracked.map((item) => {
        const insight = insights.find((i) => i.merchantNorm === item.merchantNorm);
        const detected = subs.find((s) => s.merchantNorm === item.merchantNorm);
        return (
          <li key={item.id} className="border-border rounded-lg border p-3">
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-medium">{item.name}</p>
                <p className="text-muted-foreground text-sm">
                  {item.cadence} · due {item.nextDueDate} · {item.categorySlug.replace(/_/g, ' ')}
                </p>
              </div>
              <p className="text-sm tabular-nums">{money(item.amount)}</p>
            </div>
            <p className="text-muted-foreground mt-1 text-xs capitalize">
              {item.source} · {item.status}
              {detected ? ` · ${detected.txnIds.length} observed charges` : ''}
            </p>
            {insight ? <p className="mt-2 text-sm">{insight.message}</p> : null}
          </li>
        );
      })}
      {tracked.length === 0
        ? subs.map((s) => {
            const insight = insights.find((i) => i.merchantNorm === s.merchantNorm);
            return (
              <li key={s.merchantNorm} className="border-border rounded-lg border p-3">
                <div className="flex justify-between gap-3">
                  <div>
                    <p className="font-medium">{s.merchantNorm}</p>
                    <p className="text-muted-foreground text-sm">
                      {s.cadence} · {s.amountType} · {s.txnIds.length} charges · next{' '}
                      {s.nextExpected}
                    </p>
                  </div>
                  <p className="text-sm tabular-nums">{centsToUsd(s.lastCents)}</p>
                </div>
                {insight ? <p className="mt-2 text-sm">{insight.message}</p> : null}
                <p className="text-muted-foreground mt-1 text-xs capitalize">{s.status}</p>
              </li>
            );
          })
        : null}
    </ul>
  );
}
