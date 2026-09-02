'use client';

import { useEffect, useState } from 'react';
import { InsightCard, type InsightCardModel } from './insight-card';

export function InsightFeed() {
  const [insights, setInsights] = useState<InsightCardModel[]>([]);
  const [missing, setMissing] = useState(false);

  async function load() {
    const r = await fetch('/api/pf/insights');
    const j = await r.json();
    setMissing(Boolean(j.missingSchema));
    setInsights(j.insights ?? []);
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  async function dismiss(id: string) {
    await fetch('/api/pf/insights', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    await load();
  }

  if (missing) {
    return (
      <p className="text-sm rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900">
        Insight tables are not on this database yet. Run{' '}
        <code className="font-mono text-xs">schema/004_insights_goals.sql</code> against{' '}
        <code className="font-mono text-xs">DATABASE_URL</code>.
      </p>
    );
  }

  if (insights.length === 0) return null;

  return (
    <div className="space-y-3">
      {insights.map((insight, i) => (
        <InsightCard
          key={String(insight.id ?? insight.ruleKey + i)}
          insight={{
            ...insight,
            onDismiss: insight.id ? () => dismiss(String(insight.id)) : undefined,
          }}
        />
      ))}
    </div>
  );
}
