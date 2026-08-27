import { NextResponse } from 'next/server';
import { oktaConfigFromEnv } from '@platform/auth-okta';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const okta = oktaConfigFromEnv(process.env);
  const origin = new URL(request.url).origin;
  return NextResponse.json({
    ok: true,
    origin,
    vercelEnv: process.env.VERCEL_ENV ?? null,
    authUrl: process.env.AUTH_URL ?? process.env.NEXTAUTH_URL ?? null,
    hasSecret: Boolean(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET),
    oktaConfigured: Boolean(okta.issuer && okta.clientId && okta.clientSecret),
    oktaIssuerHost: okta.issuer ? new URL(okta.issuer).host : null,
    demoLogin:
      process.env.ENABLE_DEMO_LOGIN === 'true' ||
      process.env.DEMO_LOGIN === 'true' ||
      process.env.AUTH_DEMO === 'true',
    callbackUri: `${origin}/api/auth/callback/okta`,
  });
}
