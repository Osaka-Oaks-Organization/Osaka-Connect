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

  // Link + exchange can run without webhooks. Webhooks need a public HTTPS URL.
  const readyForLink = Boolean(
    configured.clientId &&
      configured.secret &&
      configured.tokenKey &&
      configured.redirectUri,
  );
  const readyForWebhooks = readyForLink && configured.webhookUrl;
  const ready = readyForLink;

  return NextResponse.json({
    ready,
    readyForLink,
    readyForWebhooks,
    environment: plaidEnvName(),
    configured,
    products: plaidProducts().map(String),
    optionalProducts: plaidOptionalProducts().map(String),
    countryCodes: plaidCountryCodes().map(String),
    dashboardChecks: [
      'Rotate any Sandbox secret that appeared in chat/docs; paste only the new value into .env.local as PLAID_SECRET',
      'Select Personal Financial Management in Link Customization',
      'Register exact PLAID_REDIRECT_URI (http://localhost:3000/plaid/oauth) under Allowed redirect URIs',
      'Use the public Vercel /api/plaid/webhook endpoint; ngrok is unnecessary for this setup',
      'Enable Transactions (required); Auth, Identity, Liabilities, and Investments are optional',
    ],
  });
}
