import { NextResponse } from 'next/server';
import { oktaConfigFromEnv } from '@platform/auth-okta';
import { ledgerlensOktaIssuer } from '@/lib/okta-issuer';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const raw = oktaConfigFromEnv(process.env);
  const okta = { ...raw, issuer: ledgerlensOktaIssuer(raw.issuer) };
  const origin = new URL(request.url).origin;
  let oktaDiscovery: { ok: boolean; status?: number; error?: string } = { ok: false };
  if (okta.issuer) {
    try {
      const res = await fetch(`${okta.issuer}/.well-known/openid-configuration`, {
        cache: 'no-store',
      });
      oktaDiscovery = { ok: res.ok, status: res.status };
    } catch (error) {
      const cause = error instanceof Error ? (error.cause as { code?: string } | undefined) : undefined;
      oktaDiscovery = {
        ok: false,
        error: cause?.code || (error instanceof Error ? error.message : 'fetch failed'),
      };
    }
  }
  return NextResponse.json({
    ok: true,
    origin,
    vercelEnv: process.env.VERCEL_ENV ?? null,
    authUrl: process.env.AUTH_URL ?? process.env.NEXTAUTH_URL ?? null,
    hasSecret: Boolean(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET),
    oktaConfigured: Boolean(okta.issuer && okta.clientId && okta.clientSecret),
    oktaIssuerHost: okta.issuer ? new URL(okta.issuer).host : null,
    oktaDiscovery,
    demoLogin:
      process.env.ENABLE_DEMO_LOGIN === 'true' ||
      process.env.DEMO_LOGIN === 'true' ||
      process.env.AUTH_DEMO === 'true',
    callbackUri: `${origin}/api/auth/callback/okta`,
  });
}
