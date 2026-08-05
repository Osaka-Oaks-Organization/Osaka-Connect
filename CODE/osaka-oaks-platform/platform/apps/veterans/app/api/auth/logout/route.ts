import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Okta logout endpoint.
 * Clears session cookies and redirects to Okta logout or home page.
 */
export async function GET(req: Request) {
  const issuer = process.env.OKTA_ISSUER;
  const clientId = process.env.OKTA_CLIENT_ID;

  const response = NextResponse.redirect(new URL('/', req.url));

  response.cookies.delete('okta_id_token');
  response.cookies.delete('user_email');

  if (issuer && clientId) {
    const logoutUrl = new URL(`${issuer}/v1/logout`);
    logoutUrl.searchParams.set('client_id', clientId);
    logoutUrl.searchParams.set('post_logout_redirect_uri', new URL('/', req.url).toString());
    
    return NextResponse.redirect(logoutUrl.toString());
  }

  return response;
}
