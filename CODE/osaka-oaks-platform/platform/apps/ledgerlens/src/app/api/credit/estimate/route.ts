import { NextResponse } from 'next/server';
import type { LiabilityAccount } from '@platform/credit-score';
import {
  createLiabilitiesProxyCreditPort,
  DEMO_LIABILITIES,
} from '@/ports/credit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST { accounts?: LiabilityAccount[], paydownUsd?: number, useDemo?: boolean }
 * Returns directional credit estimate (+ optional paydown simulator).
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      accounts?: LiabilityAccount[];
      paydownUsd?: number;
      accountId?: string;
      useDemo?: boolean;
    };

    const accounts =
      body.useDemo || !body.accounts?.length
        ? DEMO_LIABILITIES
        : body.accounts;

    const port = createLiabilitiesProxyCreditPort();
    const estimate = port.estimate(accounts);
    const simulation =
      typeof body.paydownUsd === 'number' && body.paydownUsd > 0
        ? port.simulate(accounts, body.paydownUsd, {
            accountId: body.accountId,
          })
        : undefined;

    return NextResponse.json({
      ok: true,
      estimate,
      simulation,
      accountCount: accounts.length,
      path: 'liabilities_proxy',
      next:
        'Wire Plaid /liabilities/get into accounts[]. For real FICO, use Array (consumer-permissioned) behind CreditPort + @platform/fcra-rules.',
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : 'Credit estimate failed',
      },
      { status: 500 },
    );
  }
}

export async function GET() {
  const port = createLiabilitiesProxyCreditPort();
  const estimate = port.estimate(DEMO_LIABILITIES);
  return NextResponse.json({
    ok: true,
    estimate,
    demo: true,
    path: 'liabilities_proxy',
  });
}
