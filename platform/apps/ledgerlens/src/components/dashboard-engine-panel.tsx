'use client';

import { useEffect, useState } from 'react';
import { useLedgerStore } from '@/components/ledger-ui';
import {
  StatementScorecard,
  useScorecardFromLines,
  type ScorecardView,
} from '@/components/statement-scorecard';

type Health = { ok?: boolean; engine?: boolean };

export function DashboardEnginePanel() {
  const { lines } = useLedgerStore();
  const fromLedger = useScorecardFromLines(lines);
  const [sidecar, setSidecar] = useState<ScorecardView | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const healthRes = await fetch('/api/engine/health');
        const health = (await healthRes.json()) as Health;
        if (!health.engine || lines.length === 0) return;
        const res = await fetch('/api/engine/matrix', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            transactions: lines.map((l) => ({
              post_date: l.date,
              description_norm: l.label.toUpperCase(),
              amount_cents:
                Math.round(l.amount * 100) * (l.flow === 'income' ? 1 : -1),
              category_kind:
                l.flow === 'income'
                  ? 'income'
                  : l.flow === 'debt'
                    ? 'debt_payment'
                    : 'expense',
            })),
            cards: [],
          }),
        });
        const json = (await res.json()) as {
          ok?: boolean;
          scorecard?: {
            grossMonthlyIncomeCents: number;
            totalMonthlyDebtCents: number;
            dti: number;
            frontEndDti: number;
            incomeStability: number;
            nsf12mo: number;
            lateFee12mo: number;
            monthsVerified: number;
          };
          months?: ScorecardView['months'];
          cards?: Array<{
            name: string;
            last4?: string;
            bal: number;
            limit: number;
            apr: number;
            pay: number;
          }>;
        };
        if (!cancelled && json.ok && json.scorecard) {
          const s = json.scorecard;
          setSidecar({
            verifiedThrough: 'python sidecar',
            monthsVerified: s.monthsVerified,
            grossMonthlyIncomeCents: s.grossMonthlyIncomeCents,
            totalMonthlyDebtCents: s.totalMonthlyDebtCents,
            dti: s.dti,
            frontEndDti: s.frontEndDti,
            incomeStability: s.incomeStability,
            nsf12mo: s.nsf12mo,
            lateFee12mo: s.lateFee12mo,
            cards: (json.cards ?? []).map((c) => ({
              name: c.name,
              last4: c.last4,
              balanceCents: c.bal,
              creditLimitCents: c.limit,
              aprBps: c.apr,
              monthlyPaymentCents: c.pay,
            })),
            runway: fromLedger.runway,
            months: json.months ?? fromLedger.months,
          });
        }
      } catch {
        /* sidecar optional */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [lines, fromLedger.months, fromLedger.runway]);

  return (
    <div className="mt-10">
      <StatementScorecard data={sidecar ?? fromLedger} />
    </div>
  );
}
