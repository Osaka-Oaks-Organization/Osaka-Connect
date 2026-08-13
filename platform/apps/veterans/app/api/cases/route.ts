import { NextResponse } from 'next/server';
import { decodeSession, SESSION_COOKIE } from '@/infra/session';
import { getBenefitCaseRepository } from '@/infra/benefit-cases';

export const dynamic = 'force-dynamic';

function parseCookie(header: string | null): Record<string, string> {
  if (!header) return {};
  return Object.fromEntries(
    header.split(';').map((p) => {
      const [k, ...rest] = p.trim().split('=');
      return [k, decodeURIComponent(rest.join('=') ?? '')];
    })
  );
}

/**
 * List benefit cases for the signed-in person.
 * Uses app store directly (session already IAL2-gated by middleware for citizen VA paths).
 */
export async function GET(req: Request) {
  const session = await decodeSession(parseCookie(req.headers.get('cookie'))[SESSION_COOKIE]);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  try {
    const cases = await getBenefitCaseRepository().getCasesByPerson(session.person_id);
    return NextResponse.json({ ok: true, cases });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : String(e),
        cases: [],
      },
      { status: 502 }
    );
  }
}
