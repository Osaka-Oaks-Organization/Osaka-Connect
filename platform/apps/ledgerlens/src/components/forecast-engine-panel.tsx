'use client';

import { useMemo } from 'react';
import { useLedgerStore } from '@/components/ledger-ui';
import { buildStreams } from '@/engine/matrix';
import { projectCashflow, runway } from '@/engine/forecast';
import { centsToUsd } from '@/engine/money';
import { classifyDescription } from '@/engine/categorize';
import { normalizeDescription } from '@/engine/money';
import type { StatementTxn } from '@/engine/types';

export function ForecastEnginePanel() {
  const { lines } = useLedgerStore();

  const { points, run } = useMemo(() => {
    const txns: StatementTxn[] = lines.map((l, i) => {
      const cents = Math.round(l.amount * 100) * (l.flow === 'income' ? 1 : -1);
      const descriptionNorm = normalizeDescription(l.label);
      const verdict = classifyDescription(descriptionNorm, cents);
      return {
        index: i,
        page: 1,
        postDate: l.date,
        descriptionRaw: l.label,
        descriptionNorm,
        amountCents: cents,
        balanceCents: null,
        categoryCode: verdict.code,
        categoryKind:
          l.flow === 'income'
            ? 'income'
            : l.flow === 'debt'
              ? 'debt_payment'
              : verdict.kind === 'transfer'
                ? 'transfer'
                : 'expense',
      };
    });
    const income = buildStreams(txns, 'income');
    const debts = buildStreams(txns, 'debt_payment');
    const expenses = buildStreams(txns, 'expense');
    const starting = lines.reduce((s, l) => {
      if (l.flow === 'income') return s + Math.round(l.amount * 100);
      return s - Math.round(l.amount * 100);
    }, 0);
    const pts = projectCashflow(income, debts, expenses, starting, 3);
    return { points: pts, run: runway(pts) };
  }, [lines]);

  const preview = points.filter((_, i) => i % 7 === 0).slice(0, 12);
  const worst = points.reduce(
    (acc, p) => (p.closingCents < acc.closingCents ? p : acc),
    points[0] ?? {
      date: '',
      openingCents: 0,
      inflowCents: 0,
      outflowCents: 0,
      closingCents: 0,
      belowZero: false,
    },
  );

  return (
    <div className="bg-card border border-border rounded-lg p-6 mt-6">
      <h2 className="text-xl font-semibold mb-2">Daily cash projection</h2>
      <p className="text-sm text-muted-foreground mb-4">
        Built from recurring streams in your ledger. No score prediction — daily
        balance only, so a mid-month overdraft is visible even when the month nets
        positive.
      </p>
      {lines.length < 3 ? (
        <p className="text-muted-foreground">
          Add at least a few repeating income/expense lines (Documents or
          Transactions) to project a runway.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <div className="text-xs text-muted-foreground">First shortfall</div>
              <div className="font-semibold">
                {run.firstShortfall ?? 'none in horizon'}
              </div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Days until shortfall</div>
              <div className="font-semibold">{run.daysUntilShortfall ?? '—'}</div>
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Worst daily close</div>
              <div className="font-semibold">
                {centsToUsd(worst.closingCents)} on {worst.date}
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border">
                <tr>
                  <th className="text-left py-2">Date</th>
                  <th className="text-right py-2">In</th>
                  <th className="text-right py-2">Out</th>
                  <th className="text-right py-2">Close</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((p) => (
                  <tr key={p.date} className="border-b border-border/60">
                    <td className="py-2">{p.date}</td>
                    <td className="text-right text-green-700">{centsToUsd(p.inflowCents)}</td>
                    <td className="text-right text-red-700">{centsToUsd(p.outflowCents)}</td>
                    <td className={`text-right ${p.belowZero ? 'text-red-700' : ''}`}>
                      {centsToUsd(p.closingCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
