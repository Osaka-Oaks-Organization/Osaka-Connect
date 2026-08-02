import { NextRequest, NextResponse } from 'next/server';
import { evaluate, authorityStore, explain } from '@/server/lib/legal/legal-engine';
import type { Tradeline } from '@/server/lib/legal/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tradelines, asserted } = body;

    if (!tradelines || !Array.isArray(tradelines)) {
      return NextResponse.json(
        { error: 'tradelines array required' },
        { status: 400 }
      );
    }

    const parsedTradelines: Tradeline[] = tradelines.map((t: any) => ({
      ...t,
      dofd: t.dofd ? new Date(t.dofd) : undefined,
      date_opened: t.date_opened ? new Date(t.date_opened) : undefined,
      last_activity: t.last_activity ? new Date(t.last_activity) : undefined,
      filed_on: t.filed_on ? new Date(t.filed_on) : undefined
    }));

    const findings = evaluate(parsedTradelines, asserted || {});

    const findingsWithExplanations = findings.map(finding => {
      const explanations = explain(authorityStore, finding.authority_ids);
      return {
        ...finding,
        explanations
      };
    });

    return NextResponse.json({
      success: true,
      findings: findingsWithExplanations,
      summary: {
        total: findings.length,
        actionable: findings.filter(f => f.severity === 'actionable').length,
        review: findings.filter(f => f.severity === 'review').length,
        info: findings.filter(f => f.severity === 'info').length,
        letter_eligible: findings.filter(f => f.letter_eligible).length
      }
    });
  } catch (error) {
    console.error('Credit analysis error:', error);
    return NextResponse.json(
      { error: 'Failed to analyze credit data', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
