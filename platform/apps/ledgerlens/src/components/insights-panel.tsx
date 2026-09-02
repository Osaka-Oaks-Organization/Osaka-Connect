'use client';

import { useEffect, useMemo, useState } from 'react';
import { InsightCard } from '@/components/insight-card';
import { InsightFeed } from '@/components/insight-feed';
import { useLedgerStore } from '@/components/ledger-ui';
import { normalizeCadence, type FinanceLine } from '@/domain/finance';
import { buildMatrixPeriods, evaluateInsights } from '@/domain/insights/evaluate';
import { toCents } from '@/engine/money';

const LIQUID_KEY = 'ledgerlens.liquid_balance_cents';

export function InsightsPanel({ includeAccountFeed = false }: { includeAccountFeed?: boolean }) {
  const { lines } = useLedgerStore();
  const [liquidInput, setLiquidInput] = useState('');

  useEffect(() => {
    const stored = window.localStorage.getItem(LIQUID_KEY);
    if (stored) setLiquidInput((Number(stored) / 100).toFixed(2));
  }, []);

  const liquidCents = toCents(liquidInput) ?? 0;

  const evaluated = useMemo(() => {
    const periods = periodsFromLines(lines, liquidCents);
    return evaluateInsights(periods, liquidCents);
  }, [lines, liquidCents]);

  const insight = evaluated.insights[0];
  const suppression = evaluated.suppressions[0];

  function persistLiquid(value: string) {
    setLiquidInput(value);
    const cents = toCents(value);
    if (cents != null) window.localStorage.setItem(LIQUID_KEY, String(cents));
  }

  return (
    <div className="insight-stack">
      <label className="insight-liquid">
        Current liquid balance
        <input
          inputMode="decimal"
          value={liquidInput}
          onChange={(e) => persistLiquid(e.target.value)}
          placeholder="1694.72"
          aria-label="Current liquid balance in dollars"
        />
      </label>
      <InsightCard
        insight={{
          ruleKey: insight?.ruleKey ?? suppression?.ruleKey ?? 'emergency_fund_thin',
          facts: insight?.facts ?? {
            liquid_balance_cents: liquidCents,
            median_monthly_outflow_cents: 0,
            runway_months: '—',
          },
          message: insight?.message ?? suppressCopy(suppression?.reason),
          evidence: insight?.evidence,
          suppressed: insight ? null : suppression?.reason ?? 'insufficient_history',
        }}
      />
      {includeAccountFeed ? <InsightFeed /> : null}
    </div>
  );
}

export function periodsFromLines(lines: FinanceLine[], liquidCents: number) {
  return buildMatrixPeriods(
    lines
      .filter((line) => normalizeCadence(line.cadence) === 'once')
      .map((line) => ({
        id: line.id,
        postedDate: line.date,
        amount: line.flow === 'income' ? line.amount : -Math.abs(line.amount),
      })),
    liquidCents,
  );
}

function suppressCopy(reason: string | undefined): string {
  if (reason === 'insufficient_history') {
    return 'Need three reconciled months of dated expenses before a runway insight is generated.';
  }
  if (reason === 'zero_median_outflow') {
    return 'Median outflow is zero — suppressed rather than divided.';
  }
  if (reason === 'missing_facts') {
    return 'Required facts were missing — refused rather than guessing.';
  }
  return 'No runway insight for this window.';
}
