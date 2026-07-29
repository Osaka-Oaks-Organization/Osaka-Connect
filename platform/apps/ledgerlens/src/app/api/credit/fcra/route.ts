import { NextResponse } from 'next/server';
import {
  evaluateRule,
  loadBundledRules,
  deadlineFromReceived,
} from '@platform/fcra-rules';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST {
 *   ruleId?: string,
 *   eventDate: string,
 *   knowledgeDate: string,
 *   receivedAt?: string,
 *   calendarDays?: number
 * }
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      ruleId?: string;
      eventDate?: string;
      knowledgeDate?: string;
      receivedAt?: string;
      calendarDays?: number;
    };

    if (!body.eventDate || !body.knowledgeDate) {
      return NextResponse.json(
        { ok: false, error: 'eventDate and knowledgeDate required (ISO dates)' },
        { status: 400 },
      );
    }

    const rules = loadBundledRules();
    const selected = body.ruleId
      ? rules.filter((r) => r.id === body.ruleId)
      : rules;

    if (body.ruleId && !selected.length) {
      return NextResponse.json(
        {
          ok: false,
          error: `Unknown ruleId: ${body.ruleId}`,
          available: rules.map((r) => r.id),
        },
        { status: 404 },
      );
    }

    const evaluations = selected.map((rule) => ({
      ruleId: rule.id,
      citation: rule.citation,
      title: rule.title,
      result: evaluateRule(rule, {
        eventDate: body.eventDate!,
        knowledgeDate: body.knowledgeDate!,
      }),
      evidenceNeeded: rule.evidenceNeeded,
    }));

    const deadline =
      typeof body.calendarDays === 'number'
        ? deadlineFromReceived(body.receivedAt, body.calendarDays)
        : undefined;

    return NextResponse.json({
      ok: true,
      evaluations,
      deadline,
      note: 'Lawyer-reviewable YAML in @platform/fcra-rules/rules. Not legal advice.',
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : 'FCRA evaluate failed',
      },
      { status: 500 },
    );
  }
}

export async function GET() {
  const rules = loadBundledRules();
  return NextResponse.json({
    ok: true,
    rules: rules.map((r) => ({
      id: r.id,
      citation: r.citation,
      title: r.title,
      encodability: r.encodability,
      kind: r.kind,
    })),
  });
}
