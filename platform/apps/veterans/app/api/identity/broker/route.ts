import { NextResponse } from 'next/server';
import { CentralizedIdentityBroker } from '@/infra/identity-broker';
import type { ProviderType } from '@/ports/identity';

export const dynamic = 'force-dynamic';

const broker = new CentralizedIdentityBroker();
const ALLOWED: ProviderType[] = ['okta', 'login_gov', 'id_me', 'authentik'];

function parseProvider(raw: string | null | undefined): ProviderType | null {
  if (!raw || !ALLOWED.includes(raw as ProviderType)) return null;
  return raw as ProviderType;
}

/**
 * GET /api/identity/broker?action=discover&provider=id_me
 * GET /api/identity/broker?action=fetch&provider=login_gov  — live discovery JSON (sandbox)
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const action = url.searchParams.get('action') ?? 'discover';
  const provider = parseProvider(url.searchParams.get('provider') ?? 'okta');
  if (!provider) {
    return NextResponse.json(
      { ok: false, error: 'invalid_provider', allowed: ALLOWED },
      { status: 400 }
    );
  }

  const discoveryUrl = broker.getDiscoveryEndpoint(provider);

  if (action === 'discover') {
    return NextResponse.json({
      ok: true,
      provider,
      discoveryUrl,
      note:
        provider === 'login_gov'
          ? 'Sandbox requires .gov/.mil or agency-sponsored contractor access'
          : undefined,
      timestamp: new Date().toISOString(),
    });
  }

  if (action === 'fetch') {
    try {
      const res = await fetch(discoveryUrl, {
        headers: { accept: 'application/json' },
        next: { revalidate: 300 },
      });
      const body = await res.json().catch(() => null);
      return NextResponse.json({
        ok: res.ok,
        provider,
        discoveryUrl,
        httpStatus: res.status,
        document: body,
        timestamp: new Date().toISOString(),
      });
    } catch (e) {
      return NextResponse.json(
        {
          ok: false,
          provider,
          discoveryUrl,
          error: e instanceof Error ? e.message : String(e),
        },
        { status: 502 }
      );
    }
  }

  return NextResponse.json({ ok: false, error: 'invalid_action' }, { status: 400 });
}

/** POST { provider, claims } → NormalizedIdentity */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      provider?: ProviderType;
      claims?: Record<string, unknown>;
    };
    const provider = parseProvider(body.provider ?? 'okta');
    if (!provider) {
      return NextResponse.json(
        { ok: false, error: 'invalid_provider', allowed: ALLOWED },
        { status: 400 }
      );
    }
    const claims = body.claims ?? {};
    const normalized = broker.normalizeClaims(provider, claims);
    return NextResponse.json({
      ok: true,
      normalized,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Invalid request payload' },
      { status: 400 }
    );
  }
}
