import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { isMissingColumn, isMissingRelation } from '@/lib/pf-db';
import { detectAndStoreSubscriptions } from '@/lib/pf-subscriptions';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const result = await detectAndStoreSubscriptions(session.user.id);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    if (isMissingRelation(err) || isMissingColumn(err)) {
      return NextResponse.json({
        ok: true,
        missingSchema: true,
        subscriptions: [],
        priceInsights: [],
      });
    }
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'subscriptions failed' },
      { status: 500 },
    );
  }
}
