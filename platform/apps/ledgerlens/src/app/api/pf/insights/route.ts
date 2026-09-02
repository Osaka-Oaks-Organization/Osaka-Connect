import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { isMissingRelation } from '@/lib/pf-db';
import {
  dismissInsight,
  evaluateAndStoreInsights,
  isMissingColumn,
  listActiveInsights,
} from '@/lib/pf-insights';
import { INSIGHT_RULES, renderInsightTemplate } from '@/domain/insights/rules';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const evaluated = await evaluateAndStoreInsights(session.user.id);
    let stored: Record<string, unknown>[] = [];
    try {
      stored = (await listActiveInsights(session.user.id)) as Record<string, unknown>[];
    } catch (err) {
      if (!isMissingRelation(err) && !isMissingColumn(err)) throw err;
    }
    const insights =
      stored.length > 0
        ? stored.map((row) => {
            const rule = INSIGHT_RULES.find((r) => r.ruleKey === String(row.rule_key));
            const facts = (row.facts ?? {}) as Record<string, string | number>;
            let message = '';
            try {
              message = rule ? renderInsightTemplate(rule.template, facts) : '';
            } catch {
              message = '';
            }
            return {
              id: row.id,
              ruleKey: row.rule_key,
              severity: row.severity,
              periodStart: row.period_start,
              periodEnd: row.period_end,
              facts,
              message,
              evidence: row.evidence ?? [],
            };
          })
        : evaluated.insights.map((i) => ({ ...i, id: null }));
    return NextResponse.json({
      ok: true,
      missingSchema: evaluated.missingSchema ?? false,
      insights,
      suppressions: evaluated.suppressions,
    });
  } catch (err) {
    if (isMissingRelation(err) || isMissingColumn(err)) {
      return NextResponse.json({ ok: true, missingSchema: true, insights: [], suppressions: [] });
    }
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'insights failed' },
      { status: 500 },
    );
  }
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as { id?: string };
  if (!body.id) {
    return NextResponse.json({ ok: false, error: 'id required' }, { status: 400 });
  }
  const row = await dismissInsight(session.user.id, body.id);
  return NextResponse.json({ ok: Boolean(row) });
}
