import { NextResponse } from 'next/server';
import { decodeSession, SESSION_COOKIE } from '@/infra/session';
import { vaKeyStatus, vaApiBaseUrl } from '@/infra/va-keys';

export const dynamic = 'force-dynamic';

/**
 * Portal health for VA Track B — which sandbox keys are present (never values).
 */
export async function GET(req: Request) {
  const session = await decodeSession(parseCookie(req.headers.get('cookie'))[SESSION_COOKIE]);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const keys = vaKeyStatus();
  const configured = Object.values(keys).filter(Boolean).length;

  return NextResponse.json({
    ok: true,
    person_id: session.person_id,
    plane: session.plane,
    assurance_level: session.assurance_level,
    baseUrl: vaApiBaseUrl(),
    keysConfigured: configured,
    keys,
    note: 'API keys are server-only. Rotate any key that was pasted in chat or committed to a client bundle.',
  });
}

function parseCookie(header: string | null): Record<string, string> {
  if (!header) return {};
  return Object.fromEntries(
    header.split(';').map((p) => {
      const [k, ...rest] = p.trim().split('=');
      return [k, decodeURIComponent(rest.join('=') ?? '')];
    })
  );
}
