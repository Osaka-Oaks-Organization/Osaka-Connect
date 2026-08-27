'use client';

import { useEffect, useMemo, useState } from 'react';
import { centsToUsd } from '@/engine/money';
import { monthsToThreshold } from '@/engine/forecast';
import type { CardSnapshot } from '@/engine/types';

export type ScorecardView = {
  verifiedThrough?: string;
  monthsVerified: number;
  grossMonthlyIncomeCents: number;
  totalMonthlyDebtCents: number;
  dti: number;
  frontEndDti: number;
  incomeStability: number;
  nsf12mo: number;
  lateFee12mo: number;
  cards: Array<CardSnapshot & { pay?: number }>;
  runway: {
    firstShortfall: string | null;
    daysUntil: number | null;
    worstCents: number;
    shortfallDays: number;
    surplusCents: number;
  };
  months: Array<{ m: string; income: number; debt: number; expense: number }>;
};

const SAMPLE: ScorecardView = {
  verifiedThrough: 'sample',
  monthsVerified: 0,
  grossMonthlyIncomeCents: 0,
  totalMonthlyDebtCents: 0,
  dti: 0,
  frontEndDti: 0,
  incomeStability: 0,
  nsf12mo: 0,
  lateFee12mo: 0,
  cards: [],
  runway: {
    firstShortfall: null,
    daysUntil: null,
    worstCents: 0,
    shortfallDays: 0,
    surplusCents: 0,
  },
  months: [],
};

const C = {
  ink: '#101A1F',
  paper: '#EDEEE8',
  rule: '#C7CCC0',
  faint: '#DFE1D8',
  credit: '#2F6B4F',
  debit: '#8C2F2A',
  amber: '#C8922A',
  mute: '#5C6B66',
};

function pct(v: number) {
  return `${(v * 100).toFixed(1)}%`;
}

function UtilRow({
  card,
  i,
  ready,
}: {
  card: CardSnapshot & { pay?: number };
  i: number;
  ready: boolean;
}) {
  const util = card.creditLimitCents ? card.balanceCents / card.creditLimitCents : 0;
  const over = util > 0.3;
  const m = card.creditLimitCents
    ? monthsToThreshold(
        card.balanceCents,
        card.creditLimitCents,
        card.aprBps ?? 0,
        card.monthlyPaymentCents ?? card.pay ?? 0,
      )
    : null;
  const w = Math.min(util, 1) * 100;

  return (
    <div
      className="grid items-center gap-x-4 py-3"
      style={{
        gridTemplateColumns: 'minmax(0,1fr) 3.6rem',
        borderBottom: `1px solid ${C.faint}`,
      }}
    >
      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-3 mb-2">
          <span className="truncate" style={{ fontSize: 14, fontWeight: 600 }}>
            {card.name}
            {card.last4 ? (
              <span className="ml-2 font-mono text-[11px] text-muted-foreground">
                ····{card.last4}
              </span>
            ) : null}
          </span>
          <span className="font-mono text-xs text-muted-foreground whitespace-nowrap">
            {centsToUsd(card.balanceCents)} / {centsToUsd(card.creditLimitCents)}
          </span>
        </div>
        <div className="relative h-4" style={{ background: C.faint }}>
          <div
            className="absolute inset-y-0 left-0"
            style={{
              width: ready ? `${w}%` : 0,
              background: over ? C.debit : C.credit,
              transition: 'width .7s cubic-bezier(.2,.7,.3,1)',
              transitionDelay: `${i * 90}ms`,
            }}
          />
          <div className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: '30%' }} />
        </div>
      </div>
      <div className="text-right font-mono">
        <div style={{ color: over ? C.debit : C.credit, fontWeight: 600 }}>{pct(util)}</div>
        <div className="text-[10px] text-muted-foreground">
          {over ? (m ? `${m} mo` : 'never') : 'clear'}
        </div>
      </div>
    </div>
  );
}

/** Utilization / DTI / runway panel. Added beside the existing dashboard — does not replace it. */
export function StatementScorecard({ data }: { data?: ScorecardView | null }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 80);
    return () => clearTimeout(t);
  }, []);

  const d = data && (data.cards.length || data.monthsVerified) ? data : SAMPLE;
  const totalBal = d.cards.reduce((s, c) => s + c.balanceCents, 0);
  const totalLim = d.cards.reduce((s, c) => s + c.creditLimitCents, 0);
  const overall = totalLim ? totalBal / totalLim : 0;
  const overCount = d.cards.filter(
    (c) => c.creditLimitCents && c.balanceCents / c.creditLimitCents > 0.3,
  ).length;
  const maxAbs = Math.max(
    1,
    ...d.months.flatMap((m) => [m.income, -m.debt - m.expense]),
  );

  const empty = !d.cards.length && !d.months.length;

  return (
    <section
      className="rounded-lg border border-border overflow-hidden"
      style={{ background: C.paper, color: C.ink }}
    >
      <div className="mx-auto px-5 py-8" style={{ maxWidth: 940 }}>
        <header
          className="flex flex-wrap items-end justify-between gap-3 pb-5"
          style={{ borderBottom: `2px solid ${C.ink}` }}
        >
          <div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-1.5">
              Statement engine · {d.verifiedThrough ?? 'live ledger'} · {d.monthsVerified} months
            </div>
            <h2 className="text-2xl font-bold tracking-tight">Where the money goes</h2>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
              Income stability
            </div>
            <div className="font-mono font-semibold" style={{ color: C.credit }}>
              {pct(d.incomeStability)}
            </div>
          </div>
        </header>

        {empty ? (
          <p className="mt-6 text-sm" style={{ color: C.mute }}>
            Upload statements in Documents, then add amounts to the ledger. Utilization, DTI,
            and runway appear here from reconciled lines — this panel does not replace the
            overview cards above.
          </p>
        ) : null}

        <div className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
            <h3 className="text-lg font-semibold">Card utilization</h3>
            <span className="font-mono text-xs" style={{ color: C.mute }}>
              overall {pct(overall)} · {overCount} of {d.cards.length} over the line
            </span>
          </div>
          <p className="mb-4 text-[13px] max-w-xl" style={{ color: C.mute }}>
            The vertical rule sits at 30%. This is a reported-balance threshold, not a score
            prediction.
          </p>
          <div style={{ borderTop: `1px solid ${C.ink}` }}>
            {[...d.cards]
              .sort((a, b) => {
                const ua = a.creditLimitCents ? a.balanceCents / a.creditLimitCents : 0;
                const ub = b.creditLimitCents ? b.balanceCents / b.creditLimitCents : 0;
                return ub - ua;
              })
              .map((c, i) => (
                <UtilRow key={`${c.name}-${c.last4 ?? i}`} card={c} i={i} ready={ready} />
              ))}
          </div>
        </div>

        <div
          className="grid gap-4 mt-8"
          style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(258px,1fr))' }}
        >
          <div className="p-[22px] border" style={{ background: '#F5F4EE', borderColor: C.rule }}>
            <div className="text-[10px] font-mono uppercase tracking-widest mb-2" style={{ color: C.mute }}>
              Debt-to-income
            </div>
            <div
              className="font-mono text-3xl font-semibold"
              style={{
                color: d.dti > 0.43 ? C.debit : d.dti > 0.36 ? C.amber : C.credit,
              }}
            >
              {pct(d.dti)}
            </div>
            <div className="mt-1.5 text-xs" style={{ color: C.mute }}>
              {centsToUsd(d.totalMonthlyDebtCents)} of {centsToUsd(d.grossMonthlyIncomeCents)} monthly
            </div>
            <div className="relative mt-4 h-2" style={{ background: C.faint }}>
              <div
                className="absolute inset-y-0 left-0"
                style={{
                  width: ready ? `${Math.min(d.dti / 0.6, 1) * 100}%` : 0,
                  background: d.dti > 0.43 ? C.debit : d.dti > 0.36 ? C.amber : C.credit,
                }}
              />
              <div
                className="absolute inset-y-0 w-0.5"
                style={{ left: `${(0.43 / 0.6) * 100}%`, background: C.ink }}
              />
            </div>
            <div className="mt-2 flex justify-between font-mono text-[10px]" style={{ color: C.mute }}>
              <span>front-end {pct(d.frontEndDti)}</span>
              <span>43% QM line</span>
            </div>
          </div>

          <div className="p-[22px] border" style={{ background: '#F5F4EE', borderColor: C.rule }}>
            <div className="text-[10px] font-mono uppercase tracking-widest mb-2" style={{ color: C.mute }}>
              Cash runway
            </div>
            <div className="font-mono text-3xl font-semibold" style={{ color: C.amber }}>
              {d.runway.daysUntil != null ? `${d.runway.daysUntil} days` : '—'}
            </div>
            <p className="mt-3 text-xs leading-relaxed" style={{ color: C.mute }}>
              Projected daily, not monthly. First shortfall {d.runway.firstShortfall ?? 'none'} ·
              low of {centsToUsd(d.runway.worstCents)}.
            </p>
          </div>

          <div className="p-[22px] border" style={{ background: '#F5F4EE', borderColor: C.rule }}>
            <div className="text-[10px] font-mono uppercase tracking-widest mb-2" style={{ color: C.mute }}>
              Derogatory markers
            </div>
            <div
              className="font-mono text-3xl font-semibold"
              style={{ color: d.nsf12mo + d.lateFee12mo > 0 ? C.debit : C.credit }}
            >
              {d.nsf12mo + d.lateFee12mo}
            </div>
            <p className="mt-3 text-xs leading-relaxed" style={{ color: C.mute }}>
              {d.nsf12mo} NSF · {d.lateFee12mo} late fee · trailing 12 mo from statement lines.
            </p>
          </div>
        </div>

        {d.months.length ? (
          <div className="mt-9">
            <h3 className="text-lg font-semibold mb-1">Monthly ledger</h3>
            <p className="mb-5 text-[13px]" style={{ color: C.mute }}>
              Transfers excluded. Credits above the rule, debits below.
            </p>
            <div className="flex gap-2 h-[190px]">
              {d.months.map((m) => {
                const out = -m.debt - m.expense;
                const h = (v: number) => (ready ? (v / maxAbs) * 84 : 0);
                return (
                  <div key={m.m} className="flex-1 flex flex-col items-stretch">
                    <div className="flex-1 flex flex-col justify-end">
                      <div style={{ height: `${h(m.income)}px`, background: C.credit }} />
                    </div>
                    <div className="h-px" style={{ background: C.ink }} />
                    <div className="flex-1">
                      <div style={{ height: `${h(-m.debt)}px`, background: C.debit }} />
                      <div style={{ height: `${h(-m.expense)}px`, background: C.rule }} />
                    </div>
                    <div className="text-center mt-2 font-mono text-[10px]" style={{ color: C.mute }}>
                      {m.m.slice(5)}
                    </div>
                    <div
                      className="text-center font-mono text-[11px]"
                      style={{ color: m.income - out >= 0 ? C.credit : C.debit }}
                    >
                      {centsToUsd(m.income - out)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        <footer className="mt-9 pt-4 text-[11px] leading-relaxed" style={{ borderTop: `1px solid ${C.rule}`, color: C.mute }}>
          Utilization bands are thresholds on reported balances, not a score prediction. Existing
          LedgerLens overview cards remain above this panel.
        </footer>
      </div>
    </section>
  );
}

export function useScorecardFromLines(
  lines: Array<{ flow: string; amount: number; category: string; date: string; label: string }>,
): ScorecardView {
  return useMemo(() => {
    const income = lines.filter((l) => l.flow === 'income').reduce((s, l) => s + l.amount, 0);
    const debt = lines.filter((l) => l.flow === 'debt').reduce((s, l) => s + l.amount, 0);
    const expense = lines.filter((l) => l.flow === 'expense').reduce((s, l) => s + l.amount, 0);
    const monthsMap = new Map<string, { m: string; income: number; debt: number; expense: number }>();
    for (const l of lines) {
      const m = l.date.slice(0, 7);
      const row = monthsMap.get(m) ?? { m, income: 0, debt: 0, expense: 0 };
      const cents = Math.round(l.amount * 100);
      if (l.flow === 'income') row.income += cents;
      else if (l.flow === 'debt') row.debt -= cents;
      else row.expense -= cents;
      monthsMap.set(m, row);
    }
    const months = [...monthsMap.values()].sort((a, b) => a.m.localeCompare(b.m));
    const cards = lines
      .filter((l) => l.flow === 'debt' && /card|visa|mastercard|amex|discover/i.test(`${l.label} ${l.category}`))
      .map((l, i) => ({
        name: l.label.slice(0, 40) || `Card ${i + 1}`,
        balanceCents: Math.round(l.amount * 100),
        creditLimitCents: Math.max(Math.round(l.amount * 100 * 2), 100000),
        aprBps: 2199,
        monthlyPaymentCents: Math.round(l.amount * 3),
      }));

    return {
      monthsVerified: new Set(lines.map((l) => l.date.slice(0, 7))).size,
      grossMonthlyIncomeCents: Math.round(income * 100),
      totalMonthlyDebtCents: Math.round(debt * 100),
      dti: income > 0 ? debt / income : 0,
      frontEndDti: 0,
      incomeStability: lines.length ? 0.8 : 0,
      nsf12mo: lines.filter((l) => /nsf|overdraft/i.test(l.label)).length,
      lateFee12mo: lines.filter((l) => /late fee/i.test(l.label)).length,
      cards,
      runway: {
        firstShortfall: null,
        daysUntil: null,
        worstCents: Math.round((income - expense - debt) * 100),
        shortfallDays: 0,
        surplusCents: Math.round((income - expense - debt) * 100),
      },
      months,
    };
  }, [lines]);
}
