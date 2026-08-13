import { NextResponse } from 'next/server';
import { VAApiKeyClient } from '@/lib/va-api';
import { decodeSession, SESSION_COOKIE } from '@/infra/session';
import { getVeteransService } from '@/app/veterans-service';
import { canAccessConfirmedVeteranActions } from '@/ports/profile';
import { getProfileClient } from '@/infra/profile';
import { getVaApiKey, vaApiBaseUrl } from '@/infra/va-keys';

export const dynamic = 'force-dynamic';

/**
 * Veteran Confirmation (Track B — API key).
 * Requires federal session (person_id) + IAL2. VA token is never app identity.
 */
export async function GET(req: Request) {
  const session = await decodeSession(parseCookie(req.headers.get('cookie'))[SESSION_COOKIE]);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const apiKey = getVaApiKey('veteran-confirmation');
  if (!apiKey) {
    return NextResponse.json(
      {
        ok: false,
        error: 'VA_API_KEY_VETERAN_CONFIRMATION unset (sandbox Track B).',
        docs: 'api/va/sandbox.ts',
      },
      { status: 503 }
    );
  }

  try {
    const profile = await getProfileClient().getProfile(session.person_id);
    if (!canAccessConfirmedVeteranActions(profile)) {
      return NextResponse.json(
        { ok: false, error: 'IAL2 required for confirmation' },
        { status: 403 }
      );
    }

    const ssn = new URL(req.url).searchParams.get('ssn');
    if (!ssn) {
      return NextResponse.json({
        ok: true,
        ready: true,
        person_id: session.person_id,
        message: 'Pass ?ssn=… (sandbox test SSN) to call Confirmation API.',
      });
    }

    const client = new VAApiKeyClient({
      baseUrl: vaApiBaseUrl(),
      apiKey,
    });

    const result = await client.post<{
      veteran_status?: string;
      data?: { attributes?: { veteran_status?: string } };
    }>('/services/veteran_confirmation/v0/status', { ssn }, session.person_id);

    const confirmed =
      result?.veteran_status === 'confirmed' ||
      result?.data?.attributes?.veteran_status === 'confirmed';

    const benefitCase = await getVeteransService().recordConfirmation(
      session.person_id,
      Boolean(confirmed),
      { raw: result }
    );

    return NextResponse.json({
      ok: true,
      person_id: session.person_id,
      confirmed: Boolean(confirmed),
      case_id: benefitCase.case_id,
      result,
    });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : String(e),
      },
      { status: 502 }
    );
  }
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
