'use client';

import { useEffect, useState } from 'react';
import { centsToUsd } from '@/engine/money';
import type { DetectedSubscription } from '@/domain/insights/subscriptions';

export function SubscriptionsPanel() {
  const [subs, setSubs] = useState<DetectedSubscription[]>([]);
  const [insights, setInsights] = useState<Array<{ message: string; merchantNorm: string }>>([]);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    fetch('/api/pf/subscriptions')
      .then((r) => r.json())
      .then((j) => {
        setMissing(Boolean(j.missingSchema));
        setSubs(j.subscriptions ?? []);
        setInsights(j.priceInsights ?? []);
      })
      .catch(() => undefined);
  }, []);

  if (missing) {
    return (
      <p className="text-sm text-muted-foreground">
        Run <code className="font-mono text-xs">./scripts/apply-schema.sh schema/005_layer0.sql</code> to
        store detected subscriptions.
      </p>
    );
  }
  if (subs.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Recurring charges show up after three outflows at a stable cadence. We surface the amount —
        we do not tell you to cancel.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {subs.map((s) => {
        const insight = insights.find((i) => i.merchantNorm === s.merchantNorm);
        return (
          <li key={s.merchantNorm} className="rounded-lg border border-border p-3">
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-medium">{s.merchantNorm}</p>
                <p className="text-sm text-muted-foreground">
                  {s.cadence} · {s.amountType} · {s.txnIds.length} charges · next {s.nextExpected}
                </p>
              </div>
              <p className="tabular-nums text-sm">{centsToUsd(s.lastCents)}</p>
            </div>
            {insight ? <p className="text-sm mt-2">{insight.message}</p> : null}
            <p className="text-xs text-muted-foreground mt-1 capitalize">{s.status}</p>
          </li>
        );
      })}
    </ul>
  );
}
