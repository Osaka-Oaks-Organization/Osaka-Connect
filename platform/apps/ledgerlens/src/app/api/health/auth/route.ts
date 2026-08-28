import { NextResponse } from 'next/server';
import { oktaConfigFromEnv } from '@platform/auth-okta';
import { ledgerlensOktaIssuer } from '@/lib/okta-issuer';

export const dynamic = 'force-dynamic';

/** Safe diagnostics for NextAuth Configuration errors. Never returns secrets. */
export async function GET() {
  const raw = oktaConfigFromEnv(process.env);
  const okta = { ...raw, issuer: ledgerlensOktaIssuer(raw.issuer) };
  const origin =
    process.env.AUTH_URL ||
    process.env.NEXTAUTH_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null);

  return NextResponse.json({
    ok: true,
    vercelEnv: process.env.VERCEL_ENV ?? null,
    hasSecret: Boolean(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET),
    oktaConfigured: Boolean(okta.issuer && okta.clientId && okta.clientSecret),
    oktaIssuerHost: okta.issuer ? new URL(okta.issuer).host : null,
    callbackUrl: origin ? `${origin.replace(/\/$/, '')}/api/auth/callback/okta` : null,
    profileService: Boolean(process.env.PROFILE_SERVICE_URL),
  });
}
