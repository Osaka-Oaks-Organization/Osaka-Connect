import { NextResponse } from 'next/server';
import { plaidCountryCodes, plaidEnvName, plaidOptionalProducts, plaidProducts } from '@/lib/plaid/config';
import { requirePersonId } from '@/lib/plaid/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Configuration readiness only. Never returns credentials or encryption material. */
export async function GET() {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const configured = {
    clientId: Boolean(process.env.PLAID_CLIENT_ID?.trim()),
    secret: Boolean(process.env.PLAID_SECRET?.trim()),
    tokenKey: Boolean(
      process.env.PLAID_TOKEN_KEY?.trim() ||
        process.env.PLAID_TOKEN_ENCRYPTION_KEY?.trim() ||
        process.env.AUTH_SECRET?.trim() ||
        process.env.NEXTAUTH_SECRET?.trim(),
    ),
    redirectUri: Boolean(process.env.PLAID_REDIRECT_URI?.trim()),
    webhookUrl: Boolean(process.env.PLAID_WEBHOOK_URL?.trim()),
  };

  return NextResponse.json({
    ready: Object.values(configured).every(Boolean),
    environment: plaidEnvName(),
    configured,
    products: plaidProducts().map(String),
    optionalProducts: plaidOptionalProducts().map(String),
    countryCodes: plaidCountryCodes().map(String),
    dashboardChecks: [
      'Rotate the exposed Sandbox secret and install only the replacement',
      'Select Personal Financial Management in Link Customization',
      'Register the exact PLAID_REDIRECT_URI under Allowed redirect URIs',
      'Register a public HTTPS PLAID_WEBHOOK_URL; localhost is not reachable by Plaid',
      'Enable Transactions and Liabilities under Team Products',
    ],
  });
}
