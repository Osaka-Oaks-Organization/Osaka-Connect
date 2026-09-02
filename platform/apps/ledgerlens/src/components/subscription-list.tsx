'use client';

import { useEffect, useState } from 'react';
import { centsToUsd } from '@/engine/money';
import type { DetectedSubscription } from '@/domain/insights/subscriptions';

export function SubscriptionList() {
  const [subs, setSubs] = useState<DetectedSubscription[]>([]);
  const [insights, setInsights] = useState<Array<{ message: string }>>([]);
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
      <p className="muted">
        Subscription tables are not on this database yet. Run{' '}
        <code>./scripts/apply-schema.sh schema/005_layer0.sql</code>.
      </p>
    );
  }

  return (
    <div className="sub-list">
      <p className="muted">
        Recurring charges from your ledger. Amounts and cadence only — whether to keep a
        charge is your call (insurance, medication, and family obligations look the same
        as streaming in the data).
      </p>
      {insights.map((i) => (
        <p key={i.message} className="insight-card-copy">
          {i.message}
        </p>
      ))}
      {subs.length === 0 ? (
        <p className="muted">Need three charges at a stable interval before a subscription is listed.</p>
      ) : (
        <ul>
          {subs.map((s) => (
            <li key={s.merchantNorm}>
              <strong>{s.merchantNorm}</strong>
              <span className="muted">
                {' '}
                {s.cadence} · {s.amountType} · {centsToUsd(s.lastCents)}
                {s.priceIncreased ? ` (was ${centsToUsd(s.typicalCents)})` : ''}
                {s.status === 'lapsed' ? ' · lapsed' : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
