'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { AppLayout } from '@/components/app-layout';
import { useLedgerStore } from '@/components/ledger-ui';
import { formatUsd } from '@/domain/finance';
import {
  CHART_COLORS,
  spendingInsights,
  type InsightTxn,
} from '@/domain/spending-insights';

export default function SpendingInsightsPage() {
  const { lines, hydrated } = useLedgerStore();

  const txns: InsightTxn[] = useMemo(
    () =>
      lines.map((l) => ({
        id: l.id,
        date: l.date,
        label: l.label,
        amount: l.amount,
        flow: l.flow,
        category: l.category,
        merchant: (l.metadata as { merchant?: string } | undefined)?.merchant ?? l.label,
      })),
    [lines],
  );

  const data = useMemo(() => spendingInsights(txns), [txns]);

  return (
    <AppLayout>
      <div className="txn-page">
        <header className="txn-page-header">
          <div>
            <h1>Spending insights</h1>
            <p>
              Charts from confirmed ledger lines (Documents → Records + Plaid import).{' '}
              <Link href="/transactions">Back to transactions</Link>
            </p>
          </div>
        </header>

        {!hydrated ? (
          <p className="muted">Loading…</p>
        ) : !lines.length ? (
          <p className="muted">
            No ledger lines yet. Confirm statement rows in Documents or import from Banks.
          </p>
        ) : (
          <>
            <div className="insight-stat-grid">
              <div className="panel insight-stat">
                <h2>Money in</h2>
                <p className="insight-stat-val in">{formatUsd(data.totalIn)}</p>
              </div>
              <div className="panel insight-stat">
                <h2>Money out</h2>
                <p className="insight-stat-val out">{formatUsd(data.totalOut)}</p>
              </div>
              <div className="panel insight-stat">
                <h2>Net</h2>
                <p className={`insight-stat-val ${data.net >= 0 ? 'in' : 'out'}`}>
                  {formatUsd(data.net)}
                </p>
              </div>
            </div>

            <div className="insight-grid">
              <section className="panel">
                <h2>Spending by category</h2>
                <p className="muted">Share of expense lines</p>
                <Donut slices={data.categories} />
              </section>
              <section className="panel">
                <h2>Top merchants</h2>
                <p className="muted">By total spend</p>
                <BarChart rows={data.merchants} />
              </section>
            </div>

            <section className="panel" style={{ marginTop: '1rem' }}>
              <h2>Daily flow</h2>
              <p className="muted">Credits above the axis · debits below</p>
              <FlowChart days={data.daily} />
            </section>

            <section className="panel" style={{ marginTop: '1rem' }}>
              <h2>Category detail</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th className="num">Spend</th>
                      <th className="num">Txns</th>
                      <th className="num">Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.categories.map((c, i) => (
                      <tr key={c.category}>
                        <td>
                          <span
                            className="insight-swatch"
                            style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
                          />
                          {c.category}
                        </td>
                        <td className="num">{formatUsd(c.amount)}</td>
                        <td className="num">{c.count}</td>
                        <td className="num">{(c.share * 100).toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </AppLayout>
  );
}

function Donut({
  slices,
}: {
  slices: { category: string; amount: number; share: number }[];
}) {
  const total = slices.reduce((a, s) => a + s.amount, 0);
  if (!total) return <p className="muted">No expense data.</p>;
  const W = 300;
  const H = 220;
  const cx = 150;
  const cy = 100;
  const R = 84;
  const r = 50;
  let a0 = -Math.PI / 2;
  const paths: string[] = [];
  slices.forEach((s, i) => {
    const a1 = a0 + s.share * Math.PI * 2;
    const big = a1 - a0 > Math.PI ? 1 : 0;
    const P = (ang: number, rad: number) => [
      cx + rad * Math.cos(ang),
      cy + rad * Math.sin(ang),
    ];
    const [x0, y0] = P(a0, R);
    const [x1, y1] = P(a1, R);
    const [x2, y2] = P(a1, r);
    const [x3, y3] = P(a0, r);
    const fill = CHART_COLORS[i % CHART_COLORS.length];
    paths.push(
      `<path d="M${x0},${y0}A${R},${R} 0 ${big} 1 ${x1},${y1}L${x2},${y2}A${r},${r} 0 ${big} 0 ${x3},${y3}Z" fill="${fill}" stroke="var(--surface, #fff)" stroke-width="1.5"><title>${s.category}: ${formatUsd(s.amount)}</title></path>`,
    );
    a0 = a1;
  });
  return (
    <>
      <div
        dangerouslySetInnerHTML={{
          __html: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Spending by category">${paths.join('')}<text x="${cx}" y="${cy - 2}" text-anchor="middle" style="font:600 14px ui-monospace,monospace;fill:currentColor">${formatUsd(total)}</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" style="font:500 10px sans-serif;fill:hsl(var(--muted-foreground))">spent</text></svg>`,
        }}
      />
      <div className="insight-legend">
        {slices.slice(0, 8).map((s, i) => (
          <span key={s.category}>
            <i style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
            {s.category} {(s.share * 100).toFixed(0)}%
          </span>
        ))}
      </div>
    </>
  );
}

function BarChart({
  rows,
}: {
  rows: { merchant: string; amount: number; category: string }[];
}) {
  if (!rows.length) return <p className="muted">No merchants yet.</p>;
  const W = 420;
  const H = Math.max(160, rows.length * 28 + 24);
  const max = Math.max(...rows.map((r) => r.amount), 1);
  const left = 120;
  const bw = W - left - 48;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Top merchants">
      {rows.map((r, i) => {
        const y = 8 + i * 28;
        const w = Math.max(2, (r.amount / max) * bw);
        const fill = CHART_COLORS[i % CHART_COLORS.length];
        return (
          <g key={r.merchant}>
            <text x={left - 8} y={y + 13} textAnchor="end" className="insight-ax">
              {r.merchant.slice(0, 18)}
            </text>
            <rect x={left} y={y} width={w} height={16} rx={2} fill={fill}>
              <title>
                {r.merchant}: {formatUsd(r.amount)}
              </title>
            </rect>
            <text x={left + w + 6} y={y + 13} className="insight-ax">
              {formatUsd(r.amount)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function FlowChart({ days }: { days: { date: string; inflow: number; outflow: number }[] }) {
  if (days.length < 2) return <p className="muted">Need more dated lines for a flow chart.</p>;
  const W = 860;
  const H = 220;
  const P = { l: 48, r: 12, t: 12, b: 28 };
  const max = Math.max(...days.map((d) => Math.max(d.inflow, d.outflow)), 1);
  const mid = P.t + (H - P.t - P.b) / 2;
  const bw = (W - P.l - P.r) / days.length;
  const h = (v: number) => (v / max) * ((H - P.t - P.b) / 2);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Daily flow">
      <line
        x1={P.l}
        x2={W - P.r}
        y1={mid}
        y2={mid}
        stroke="hsl(var(--border))"
        strokeWidth={1}
      />
      {days.map((d, i) => {
        const x = P.l + i * bw + bw * 0.15;
        const w = Math.max(1.5, bw * 0.7);
        return (
          <g key={d.date}>
            {d.inflow > 0 ? (
              <rect
                x={x}
                y={mid - h(d.inflow)}
                width={w}
                height={h(d.inflow)}
                fill="var(--mint-dim, #1B7355)"
                rx={1}
              >
                <title>
                  {d.date} in {formatUsd(d.inflow)}
                </title>
              </rect>
            ) : null}
            {d.outflow > 0 ? (
              <rect
                x={x}
                y={mid}
                width={w}
                height={h(d.outflow)}
                fill="var(--danger, #A8322E)"
                rx={1}
              >
                <title>
                  {d.date} out {formatUsd(d.outflow)}
                </title>
              </rect>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
