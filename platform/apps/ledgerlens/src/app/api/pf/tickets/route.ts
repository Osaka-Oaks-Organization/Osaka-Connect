import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createTicket } from '@/lib/pf-db';

export const dynamic = 'force-dynamic';

/** Bill negotiation is a work ticket, not a human ops team. */
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as { merchant?: string; amount?: number; notes?: string };
  if (!body.merchant) {
    return NextResponse.json({ ok: false, error: 'merchant required' }, { status: 400 });
  }
  const ticket = await createTicket(session.user.id, body);
  return NextResponse.json({ ok: true, ticket });
}
