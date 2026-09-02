'use client';

import { centsToUsd } from '@/engine/money';
import { runwayBarFill, runwayMonthsLabel } from '@/engine/insight-math';

export type InsightCardModel = {
  id?: string | null;
  ruleKey?: string;
  severity?: number;
  periodStart?: string;
  periodEnd?: string;
  facts: Record<string, string | number>;
  message: string;
  evidence?: Array<{ sourceTable: string; sourceId: string | number }>;
  suppressed?: string | null;
  onDismiss?: () => void;
};

export function InsightCard({ insight }: { insight: InsightCardModel }) {
  const liquidCents = Number(insight.facts.liquid_balance_cents ?? 0);
  const outflowCents = Number(insight.facts.median_monthly_outflow_cents ?? 0);
  const fill = runwayBarFill(liquidCents, outflowCents);
  const label =
    typeof insight.facts.runway_months === 'string'
      ? insight.facts.runway_months
      : runwayMonthsLabel(liquidCents, outflowCents);
  const muted = Boolean(insight.suppressed);

  return (
    <article className="insight-card">
      <header className="insight-card-head">
        <h2>Emergency fund</h2>
        <p className="insight-card-kicker">3-month runway</p>
      </header>
      <svg
        className="insight-runway"
        viewBox="0 0 320 36"
        role="img"
        aria-label={`${label} months of coverage versus a 3-month benchmark`}
      >
        <rect x="0" y="10" width="300" height="16" rx="2" fill="var(--fog)" />
        <rect x="0" y="10" width={fill} height="16" rx="2" fill="var(--mint-dim)" />
        <line x1="300" y1="6" x2="300" y2="30" stroke="var(--ink)" strokeWidth="2" />
        <text x="0" y="8" fontSize="8" fill="#5a6f66">
          0
        </text>
        <text x="292" y="8" fontSize="8" fill="var(--ink)" textAnchor="end">
          3 mo
        </text>
      </svg>
      <p className={muted ? 'muted' : 'insight-card-copy'}>{insight.message}</p>
      <dl className="insight-facts">
        <div>
          <dt>Liquid balance</dt>
          <dd>{centsToUsd(liquidCents)}</dd>
        </div>
        <div>
          <dt>Median monthly outflow</dt>
          <dd>{centsToUsd(outflowCents)}</dd>
        </div>
        <div>
          <dt>Coverage</dt>
          <dd>{label} months</dd>
        </div>
      </dl>
      {insight.evidence && insight.evidence.length > 0 ? (
        <p className="insight-evidence muted">
          Evidence:{' '}
          {insight.evidence.map((e) => `${e.sourceTable} #${e.sourceId}`).join(', ')}
        </p>
      ) : null}
      {insight.onDismiss ? (
        <button type="button" className="insight-dismiss" onClick={insight.onDismiss}>
          Dismiss
        </button>
      ) : null}
    </article>
  );
}
