import { NextResponse } from 'next/server';
import {
  authorityIdsForCitation,
  evaluateTradelines,
  explainAuthorities,
  getCorpusMeta,
  type TradelineInput,
} from '@/domain/legal/legal-engine';
import { requirePersonId } from '@/lib/plaid/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET  — corpus meta + optional ?ids=a,b explain
 * POST — evaluate tradelines → findings + explanations (Layer 2 + 3)
 */
export async function GET(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL(req.url);
  const ids = (url.searchParams.get('ids') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const citation = url.searchParams.get('citation')?.trim();

  const authorityIds = ids.length ? ids : citation ? authorityIdsForCitation(citation) : [];

  return NextResponse.json({
    meta: getCorpusMeta(),
    explanations: authorityIds.length ? explainAuthorities(authorityIds) : [],
  });
}

export async function POST(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json()) as {
    tradelines?: TradelineInput[];
    asserted?: Record<string, Record<string, unknown>>;
  };

  const tradelines = body.tradelines ?? [];
  const findings = evaluateTradelines(tradelines, body.asserted ?? {}).map((finding) => ({
    ...finding,
    authorities: explainAuthorities(finding.authorityIds),
  }));
  const authorityIds = [...new Set(findings.flatMap((f) => f.authorityIds))];

  return NextResponse.json({
    meta: getCorpusMeta(),
    findings,
    explanations: explainAuthorities(authorityIds),
    disclaimer:
      'Educational observations for factual review only. A finding is not a legal conclusion or legal advice.',
  });
}
