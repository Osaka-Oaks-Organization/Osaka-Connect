'use client';

import { useEffect, useState } from 'react';
import { centsToUsd } from '@/engine/money';
import { money } from '@/lib/money-format';
import type { DetectedSubscription } from '@/domain/insights/subscriptions';
import type { TrackedRecurringExpense } from '@/domain/pf/subscriptions';

export function SubscriptionList() {
  const [subs, setSubs] = useState<DetectedSubscription[]>([]);
  const [tracked, setTracked] = useState<TrackedRecurringExpense[]>([]);
  const [insights, setInsights] = useState<Array<{ message: string; merchantNorm?: string }>>([]);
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
      <p className="muted">
        Subscription tables are not on this database yet. Run{' '}
        <code>./scripts/apply-schema.sh schema/005_layer0.sql</code>.
      </p>
    );
  }

  return (
    <div className="sub-list">
      <p className="muted">
        Track recurring charges with their next due date so they roll into budget projections.
      </p>
      {insights.map((i) => (
        <p key={i.message} className="insight-card-copy">
          {i.message}
        </p>
      ))}
      {tracked.length === 0 && subs.length === 0 ? (
        <p className="muted">
          Need three charges at a stable interval before a subscription is detected, or add one on
          the Budget screen.
        </p>
      ) : (
        <ul>
          {tracked.map((item) => {
            const detected = subs.find((s) => s.merchantNorm === item.merchantNorm);
            return (
              <li key={item.id}>
                <strong>{item.name}</strong>
                <span className="muted">
                  {' '}
                  {item.cadence} · next {item.nextDueDate} · {money(item.amount)} ·{' '}
                  {item.categorySlug.replace(/_/g, ' ')} · {item.source}
                  {detected ? ` · ${detected.txnIds.length} charges observed` : ''}
                </span>
              </li>
            );
          })}
          {tracked.length === 0
            ? subs.map((s) => (
                <li key={s.merchantNorm}>
                  <strong>{s.merchantNorm}</strong>
                  <span className="muted">
                    {' '}
                    {s.cadence} · {s.amountType} · {centsToUsd(s.lastCents)}
                    {s.priceIncreased ? ` (was ${centsToUsd(s.typicalCents)})` : ''}
                    {s.status === 'lapsed' ? ' · lapsed' : ''}
                  </span>
                </li>
              ))
            : null}
        </ul>
      )}
    </div>
  );
}
