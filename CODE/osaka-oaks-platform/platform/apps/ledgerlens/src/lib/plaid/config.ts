import {
  CountryCode,
  Products,
  type LinkTokenCreateRequest,
} from 'plaid';

/** Plaid retired the old "development" env — only sandbox | production. */
export type PlaidEnvName = 'sandbox' | 'production';

function required(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

export function plaidEnvName(): PlaidEnvName {
  const raw = (process.env.PLAID_ENV ?? 'sandbox').toLowerCase();
  if (raw === 'production') return 'production';
  // Map legacy "development" → sandbox so cutover mistakes don't hit the wrong host
  return 'sandbox';
}

const PRODUCT_MAP: Record<string, Products> = {
  auth: Products.Auth,
  transactions: Products.Transactions,
  identity: Products.Identity,
  assets: Products.Assets,
  liabilities: Products.Liabilities,
  investments: Products.Investments,
  income: Products.IncomeVerification,
  statements: Products.Statements,
};

function parseProductList(raw: string | undefined, fallback: string): Products[] {
  return (raw ?? fallback)
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean)
    .map((p) => PRODUCT_MAP[p])
    .filter((p): p is Products => Boolean(p));
}

/** Required Link products — keep short so Link doesn't hard-fail at institutions. */
export function plaidProducts(): Products[] {
  return parseProductList(process.env.PLAID_PRODUCTS, 'transactions');
}

/**
 * Optional products — institutions that lack them still complete Link.
 * Balance is deliberately absent: Plaid says it is not a Link product and is
 * automatically available through /accounts/balance/get on initialized Items.
 * Auth and Identity are optional: they enrich supported Items without making
 * institutions that lack those products fail the Transactions Link flow.
 * Enable in Dashboard: Settings → Team → Products
 * https://dashboard.plaid.com/settings/team/products
 */
export function plaidOptionalProducts(): Products[] {
  return parseProductList(
    process.env.PLAID_OPTIONAL_PRODUCTS,
    'auth,identity,liabilities,investments',
  );
}

export function plaidCountryCodes(): CountryCode[] {
  const raw = process.env.PLAID_COUNTRY_CODES ?? 'US';
  const map: Record<string, CountryCode> = {
    US: CountryCode.Us,
    CA: CountryCode.Ca,
    GB: CountryCode.Gb,
  };
  return raw
    .split(',')
    .map((c) => c.trim().toUpperCase())
    .map((c) => map[c])
    .filter((c): c is CountryCode => Boolean(c));
}

export function getPlaidCredentials() {
  return {
    clientId: required('PLAID_CLIENT_ID'),
    secret: required('PLAID_SECRET'),
    env: plaidEnvName(),
    apiVersion: process.env.PLAID_API_VERSION ?? '2020-09-14',
  };
}

export function linkTokenBaseRequest(
  clientUserId: string,
  opts?: { accessToken?: string; updateMode?: boolean },
): LinkTokenCreateRequest {
  const products = plaidProducts();
  const optional = plaidOptionalProducts().filter((p) => !products.includes(p));
  const redirectUri = process.env.PLAID_REDIRECT_URI?.trim() || undefined;
  const webhook = process.env.PLAID_WEBHOOK_URL?.trim() || undefined;

  if (opts?.updateMode && opts.accessToken) {
    return {
      user: { client_user_id: clientUserId },
      client_name: 'LedgerLens',
      country_codes: plaidCountryCodes(),
      language: 'en',
      access_token: opts.accessToken,
      redirect_uri: redirectUri,
      webhook,
    };
  }

  const req: LinkTokenCreateRequest = {
    user: { client_user_id: clientUserId },
    client_name: 'LedgerLens',
    products,
    country_codes: plaidCountryCodes(),
    language: 'en',
    redirect_uri: redirectUri,
    webhook,
  };

  if (optional.length) {
    // SDK typings may lag — optional_products is supported by Link API
    (req as LinkTokenCreateRequest & { optional_products?: Products[] }).optional_products =
      optional;
  }

  return req;
}

export const PLAID_ENV = plaidEnvName;
