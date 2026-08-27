import React, { useState, useEffect } from "react";

/* Landing page for /dashboard.
   Data shapes match app/pipeline/matrix.py (scorecard, cashflow_matrix)
   and app/pipeline/forecast.py (runway, months_to_threshold). */

const C = {
  ink: "#101A1F", paper: "#EDEEE8", rule: "#C7CCC0", faint: "#DFE1D8",
  credit: "#2F6B4F", debit: "#8C2F2A", amber: "#C8922A", mute: "#5C6B66",
};

const money = (c, sign = false) => {
  const v = Math.abs(c) / 100;
  const s = v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${sign && c < 0 ? "−" : ""}$${s}`;
};
const pct = (v) => `${(v * 100).toFixed(1)}%`;

const DATA = {
  verifiedThrough: "Jul 2026", monthsVerified: 14,
  grossMonthlyIncomeCents: 742_300, totalMonthlyDebtCents: 268_450,
  dti: 0.3616, frontEndDti: 0.2183, incomeStability: 0.94,
  nsf12mo: 2, lateFee12mo: 1,
  cards: [
    { name: "Chase Freedom", last4: "8812", bal: 612_400, limit: 850_000, apr: 2449, pay: 15_000 },
    { name: "Capital One Quicksilver", last4: "0391", bal: 208_800, limit: 300_000, apr: 2699, pay: 8_500 },
    { name: "Discover it", last4: "6620", bal: 141_500, limit: 550_000, apr: 1899, pay: 9_000 },
    { name: "Amex Blue Cash", last4: "1004", bal: 38_200, limit: 700_000, apr: 2199, pay: 5_000 },
  ],
  runway: { firstShortfall: "2026-10-03", daysUntil: 44, worstCents: -18_640, shortfallDays: 5, surplusCents: 61_200 },
  months: [
    { m: "2026-03", income: 742_300, debt: -268_450, expense: -402_100 },
    { m: "2026-04", income: 742_300, debt: -268_450, expense: -455_800 },
    { m: "2026-05", income: 806_100, debt: -268_450, expense: -418_300 },
    { m: "2026-06", income: 742_300, debt: -281_200, expense: -491_600 },
    { m: "2026-07", income: 742_300, debt: -268_450, expense: -437_900 },
  ],
};

/* Months of current payment until the card clears 29% utilization.
   Mirrors forecast.months_to_threshold — null means the payment loses to interest. */
function monthsTo29(bal, limit, aprBps, pay) {
  let b = bal; const r = aprBps / 10000 / 12;
  for (let m = 1; m <= 120; m++) {
    b = Math.max(0, b + b * r - pay);
    if (b / limit <= 0.29) return m;
    if (b >= bal) return null;
  }
  return null;
}

/* ── SIGNATURE ── the utilization ledger. One row per card, a hard tick at 30%.
   The bar is the whole argument: over the line, and how far. */
function UtilRow({ card, i, ready }) {
  const util = card.bal / card.limit;
  const over = util > 0.3;
  const m = monthsTo29(card.bal, card.limit, card.apr, card.pay);
  const w = Math.min(util, 1) * 100;

  return (
    <div className="grid items-center gap-x-4 py-3"
      style={{ gridTemplateColumns: "minmax(0,1fr) 3.6rem", borderBottom: `1px solid ${C.faint}` }}>
      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-3 mb-2">
          <span className="truncate" style={{ fontSize: 14, fontWeight: 600, letterSpacing: "-.01em" }}>
            {card.name}
            <span className="ml-2" style={{ font: "400 11px 'IBM Plex Mono',monospace", color: C.mute }}>
              ····{card.last4}
            </span>
          </span>
          <span style={{ font: "500 12px 'IBM Plex Mono',monospace", color: C.mute, whiteSpace: "nowrap" }}>
            {money(card.bal)} <span style={{ color: C.rule }}>/</span> {money(card.limit)}
          </span>
        </div>

        <div className="relative" style={{ height: 16, background: C.faint }}>
          <div className="absolute inset-y-0 left-0 util-bar"
            style={{ width: ready ? `${w}%` : 0, background: over ? C.debit : C.credit,
                     transitionDelay: `${i * 90}ms` }} />
          {/* the line that matters */}
          <div className="absolute inset-y-0" style={{ left: "30%", width: 2, background: C.ink }} />
          <div className="absolute" style={{ left: "30%", top: -5, width: 2, height: 5, background: C.ink }} />
        </div>
      </div>

      <div className="text-right">
        <div style={{ font: "600 15px 'IBM Plex Mono',monospace", color: over ? C.debit : C.credit }}>
          {pct(util)}
        </div>
        <div style={{ font: "400 10px 'IBM Plex Mono',monospace", color: C.mute }}>
          {over ? (m ? `${m} mo` : "never") : "clear"}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, tone }) {
  return (
    <div>
      <div className="eyebrow">{label}</div>
      <div style={{ font: `600 30px/1 'IBM Plex Mono',monospace`, color: tone || C.ink, letterSpacing: "-.02em" }}>
        {value}
      </div>
      {sub && <div className="mt-1.5" style={{ fontSize: 12, color: C.mute }}>{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 80); return () => clearTimeout(t); }, []);

  const d = DATA;
  const totalBal = d.cards.reduce((s, c) => s + c.bal, 0);
  const totalLim = d.cards.reduce((s, c) => s + c.limit, 0);
  const overall = totalBal / totalLim;
  const overCount = d.cards.filter((c) => c.bal / c.limit > 0.3).length;
  const maxAbs = Math.max(...d.months.flatMap((m) => [m.income, -m.debt - m.expense]));

  return (
    <div style={{ background: C.paper, color: C.ink, minHeight: "100%", fontFamily: "Archivo, system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
        .eyebrow{font:500 10px/1 'IBM Plex Mono',monospace;letter-spacing:.14em;text-transform:uppercase;color:${C.mute};margin-bottom:8px}
        .util-bar{transition:width .7s cubic-bezier(.2,.7,.3,1)}
        .bar-col{transition:height .6s cubic-bezier(.2,.7,.3,1)}
        .card{background:#F5F4EE;border:1px solid ${C.rule};padding:22px}
        :focus-visible{outline:2px solid ${C.ink};outline-offset:2px}
        @media (prefers-reduced-motion:reduce){.util-bar,.bar-col{transition:none}}
      `}</style>

      <div className="mx-auto px-5 py-8" style={{ maxWidth: 940 }}>

        <header className="flex flex-wrap items-end justify-between gap-3 pb-5"
          style={{ borderBottom: `2px solid ${C.ink}` }}>
          <div>
            <div className="eyebrow" style={{ marginBottom: 6 }}>
              Verified through {d.verifiedThrough} · {d.monthsVerified} months of statements
            </div>
            <h1 style={{ font: "700 27px/1.1 Archivo, sans-serif", letterSpacing: "-.025em" }}>
              Where the money goes
            </h1>
          </div>
          <div className="text-right">
            <div className="eyebrow">Income stability</div>
            <div style={{ font: "600 17px 'IBM Plex Mono',monospace", color: C.credit }}>
              {pct(d.incomeStability)}
            </div>
          </div>
        </header>

        {/* HERO */}
        <section className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
            <h2 style={{ font: "600 19px Archivo, sans-serif", letterSpacing: "-.015em" }}>
              Card utilization
            </h2>
            <span style={{ font: "500 12px 'IBM Plex Mono',monospace", color: C.mute }}>
              overall {pct(overall)} · {overCount} of {d.cards.length} over the line
            </span>
          </div>
          <p className="mb-4" style={{ fontSize: 13, color: C.mute, maxWidth: 560 }}>
            The vertical rule sits at 30%. Balances reported above it are the fastest
            thing on this page to change — utilization updates on the next reporting
            cycle, while payment history only heals with time.
          </p>
          <div style={{ borderTop: `1px solid ${C.ink}` }}>
            {[...d.cards].sort((a, b) => b.bal / b.limit - a.bal / a.limit)
              .map((c, i) => <UtilRow key={c.last4} card={c} i={i} ready={ready} />)}
          </div>
        </section>

        {/* DTI + RUNWAY */}
        <section className="grid gap-4 mt-8" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(258px,1fr))" }}>
          <div className="card">
            <Stat label="Debt-to-income" value={pct(d.dti)}
              tone={d.dti > 0.43 ? C.debit : d.dti > 0.36 ? C.amber : C.credit}
              sub={`${money(d.totalMonthlyDebtCents)} of ${money(d.grossMonthlyIncomeCents)} monthly`} />
            <div className="relative mt-4" style={{ height: 8, background: C.faint }}>
              <div className="util-bar absolute inset-y-0 left-0"
                style={{ width: ready ? `${Math.min(d.dti / 0.6, 1) * 100}%` : 0,
                         background: d.dti > 0.43 ? C.debit : d.dti > 0.36 ? C.amber : C.credit }} />
              <div className="absolute inset-y-0" style={{ left: `${(0.43 / 0.6) * 100}%`, width: 2, background: C.ink }} />
            </div>
            <div className="mt-2 flex justify-between" style={{ font: "400 10px 'IBM Plex Mono',monospace", color: C.mute }}>
              <span>front-end {pct(d.frontEndDti)}</span><span>43% QM line</span>
            </div>
          </div>

          <div className="card">
            <Stat label="Cash runway" value={`${d.runway.daysUntil} days`} tone={C.amber}
              sub={`First shortfall ${d.runway.firstShortfall} · low of ${money(d.runway.worstCents, true)}`} />
            <p className="mt-3" style={{ fontSize: 12, color: C.mute, lineHeight: 1.5 }}>
              Projected daily, not monthly. The month closes {money(d.runway.surplusCents)} ahead
              and still dips below zero on {d.runway.shortfallDays} days — rent lands before payroll.
            </p>
          </div>

          <div className="card">
            <Stat label="Derogatory markers" value={`${d.nsf12mo + d.lateFee12mo}`}
              tone={d.nsf12mo + d.lateFee12mo > 0 ? C.debit : C.credit}
              sub={`${d.nsf12mo} NSF · ${d.lateFee12mo} late fee · trailing 12 mo`} />
            <p className="mt-3" style={{ fontSize: 12, color: C.mute, lineHeight: 1.5 }}>
              Counted from statement lines, not a credit file. Useful as an early
              signal before it reaches a report.
            </p>
          </div>
        </section>

        {/* LEDGER */}
        <section className="mt-9">
          <h2 className="mb-1" style={{ font: "600 19px Archivo, sans-serif", letterSpacing: "-.015em" }}>
            Monthly ledger
          </h2>
          <p className="mb-5" style={{ fontSize: 13, color: C.mute }}>
            Transfers excluded. Credits above the rule, debits below.
          </p>

          <div className="flex gap-2" style={{ height: 190 }}>
            {d.months.map((m) => {
              const out = -m.debt - m.expense;
              const h = (v) => (ready ? (v / maxAbs) * 84 : 0);
              return (
                <div key={m.m} className="flex-1 flex flex-col items-stretch">
                  <div className="flex-1 flex flex-col justify-end">
                    <div className="bar-col" style={{ height: `${h(m.income)}px`, background: C.credit }} />
                  </div>
                  <div style={{ height: 1, background: C.ink }} />
                  <div className="flex-1">
                    <div className="bar-col" style={{ height: `${h(-m.debt)}px`, background: C.debit }} />
                    <div className="bar-col" style={{ height: `${h(-m.expense)}px`, background: C.rule }} />
                  </div>
                  <div className="text-center mt-2" style={{ font: "400 10px 'IBM Plex Mono',monospace", color: C.mute }}>
                    {m.m.slice(5)}
                  </div>
                  <div className="text-center" style={{ font: "500 11px 'IBM Plex Mono',monospace",
                        color: m.income - out >= 0 ? C.credit : C.debit }}>
                    {money(m.income - out, true)}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1 mt-4 pt-3" style={{ borderTop: `1px solid ${C.rule}` }}>
            {[["Income", C.credit], ["Debt service", C.debit], ["Expenses", C.rule]].map(([l, c]) => (
              <span key={l} className="flex items-center gap-2"
                style={{ font: "400 11px 'IBM Plex Mono',monospace", color: C.mute }}>
                <span style={{ width: 9, height: 9, background: c, display: "inline-block" }} />{l}
              </span>
            ))}
          </div>
        </section>

        <footer className="mt-9 pt-4" style={{ borderTop: `1px solid ${C.rule}`, fontSize: 11, color: C.mute, lineHeight: 1.6 }}>
          Every figure traces to a reconciled statement line. Open any number to see
          the source page. Utilization bands are thresholds on reported balances, not
          a score prediction.
        </footer>
      </div>
    </div>
  );
}
