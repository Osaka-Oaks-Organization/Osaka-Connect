import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createAccount, isMissingRelation, listAccounts } from '@/lib/pf-db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const accounts = await listAccounts(session.user.id);
    return NextResponse.json({ ok: true, accounts });
  } catch (err) {
    if (isMissingRelation(err)) {
      return NextResponse.json({ ok: true, missingSchema: true, accounts: [] });
    }
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'list failed' },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as {
    name?: string;
    type?: 'depository' | 'credit' | 'loan' | 'investment';
    institution?: string;
    current_bal?: number;
  };
  if (!body.name || !body.type) {
    return NextResponse.json({ ok: false, error: 'name and type required' }, { status: 400 });
  }
  const account = await createAccount(session.user.id, {
    name: body.name,
    type: body.type,
    institution: body.institution,
    current_bal: body.current_bal,
  });
  return NextResponse.json({ ok: true, account });
}
