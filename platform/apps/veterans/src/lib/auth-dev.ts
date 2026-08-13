import { NextResponse } from 'next/server';

function envSet(...keys: string[]): boolean {
  return keys.some((k) => Boolean(process.env[k]?.trim()));
}

function isLocalAppUrl(): boolean {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? '';
  return /localhost|127\.0\.0\.1/.test(appUrl) || process.env.DOCKER_DEV === 'true';
}

/**
 * Local-only IdP bypass.
 * ALLOW_DEV_AUTH=true enables it. Blocked on Vercel production.
 * Allowed when NODE_ENV≠production, or local docker prod images hitting localhost.
 */
export function isDevAuthAllowed(): boolean {
  if (process.env.ALLOW_DEV_AUTH !== 'true') return false;
  if (process.env.VERCEL_ENV === 'production') return false;
  if (process.env.NODE_ENV !== 'production') return true;
  return isLocalAppUrl();
}

export function hasLoginGovCredentials(): boolean {
  return envSet('LOGIN_GOV_CLIENT_ID', 'LOGINGOV_CLIENT_ID');
}

export function hasIdMeCredentials(): boolean {
  return envSet('ID_ME_CLIENT_ID', 'IDME_CLIENT_ID');
}

export function hasOktaCredentials(): boolean {
  return envSet('OKTA_CLIENT_ID') && envSet('OKTA_ORG_URL', 'OKTA_DOMAIN', 'OKTA_ISSUER');
}

/**
 * When real IdP env is missing but ALLOW_DEV_AUTH=true, continue the user journey
 * via /api/auth/dev-login instead of returning a raw 503 JSON body.
 */
export function redirectToDevLogin(
  req: Request,
  opts: { plane: 'citizen' | 'workforce'; idp?: 'login_gov' | 'id_me' }
): NextResponse {
  const base =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (() => {
      const u = new URL(req.url);
      // Docker/dev often binds 0.0.0.0 — browsers need a loopback host
      if (u.hostname === '0.0.0.0') u.hostname = 'localhost';
      return u.origin;
    })();
  const url = new URL('/api/auth/dev-login', base);
  url.searchParams.set('plane', opts.plane);
  if (opts.idp) url.searchParams.set('idp', opts.idp);
  return NextResponse.redirect(url);
}

/** Prefer HTML redirect for browsers; JSON only when client asks for it. */
export function missingIdpResponse(
  req: Request,
  opts: {
    plane: 'citizen' | 'workforce';
    idp?: 'login_gov' | 'id_me';
    error: string;
    hint: string;
    docs?: string;
  }
): NextResponse {
  if (isDevAuthAllowed()) {
    return redirectToDevLogin(req, { plane: opts.plane, idp: opts.idp });
  }

  const accept = req.headers.get('accept') ?? '';
  const wantsHtml = accept.includes('text/html');
  const body = {
    ok: false as const,
    error: opts.error,
    hint: `${opts.hint} For local stack without Partner Portal access, set ALLOW_DEV_AUTH=true (see .env.example).`,
    docs: opts.docs,
    devLogin: '/api/auth/dev-login?plane=citizen&idp=login_gov',
  };

  if (wantsHtml) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Sign-in unavailable</title>
<style>body{font-family:system-ui,sans-serif;max-width:36rem;margin:3rem auto;padding:0 1rem;line-height:1.5}
a{color:#0284c7}</style></head><body>
<h1>Sign-in not configured</h1>
<p>${body.error}</p>
<p>${body.hint}</p>
<p><a href="/api/auth/dev-login?plane=citizen&idp=login_gov">Continue with local dev login</a>
 · <a href="/">Home</a></p>
</body></html>`;
    return new NextResponse(html, {
      status: 503,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  }

  return NextResponse.json(body, { status: 503 });
}
