import { NextResponse } from 'next/server';
import { analyzeCreditReport, tradelinesToLiabilities } from '@/domain/credit-report';
import { createLiabilitiesProxyCreditPort } from '@/ports/credit';
import { requirePersonId } from '@/lib/plaid/session';
import { deleteCreditData, latestCreditReport, saveCreditReport } from '@/lib/credit-persistence';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const personId = await requirePersonId();
  if (!personId)
    return NextResponse.json({ ok: false, error: 'Sign in required.' }, { status: 401 });
  return NextResponse.json({ ok: true, report: await latestCreditReport(personId) });
}

export async function DELETE() {
  const personId = await requirePersonId();
  if (!personId)
    return NextResponse.json({ ok: false, error: 'Sign in required.' }, { status: 401 });
  await deleteCreditData(personId);
  return NextResponse.json({ ok: true });
}

/**
 * POST { text, filename?, paydownUsd?, accountId? }
 * Parses user-uploaded credit-report text into tradelines + educational estimate.
 */
export async function POST(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json(
      { ok: false, error: 'Sign in required to parse credit reports.' },
      { status: 401 },
    );
  }

  try {
    const body = (await req.json()) as {
      text?: string;
      filename?: string;
      paydownUsd?: number;
      accountId?: string;
    };
    const text = body.text?.trim() ?? '';
    if (text.length < 40) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Provide extracted credit-report text (upload PDF first).',
        },
        { status: 400 },
      );
    }

    const analysis = analyzeCreditReport(text, body.filename);
    if (!analysis.tradelines.length) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Text extraction completed, but no recognizable account/tradeline sections were found. The empty result was not saved.',
          bureau: analysis.bureau,
          warnings: analysis.warnings,
        },
        { status: 422 },
      );
    }
    const accounts = tradelinesToLiabilities(analysis.tradelines);
    const port = createLiabilitiesProxyCreditPort();
    const simulation =
      typeof body.paydownUsd === 'number' && body.paydownUsd > 0 && accounts.length
        ? port.simulate(accounts, body.paydownUsd, {
            accountId: body.accountId,
          })
        : undefined;
    const saved = await saveCreditReport(personId, body.filename, analysis);

    return NextResponse.json({
      ok: true,
      analysis,
      parsed: analysis,
      estimate: analysis.estimate,
      simulation,
      accountCount: accounts.length,
      disclaimer: analysis.disclaimer,
      saved,
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : 'Credit report parse failed',
      },
      { status: 500 },
    );
  }
}
