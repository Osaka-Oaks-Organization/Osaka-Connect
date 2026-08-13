import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, decodeSession } from '@/infra/session';
import { can, normalizeRoles } from '@/lib/rbac';

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await decodeSession(req.cookies.get(SESSION_COOKIE)?.value);

  if (!session) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
    }
    const login =
      pathname.startsWith('/staff') ||
      pathname.startsWith('/admin') ||
      pathname.startsWith('/api-services')
        ? new URL('/api/auth/okta', req.url)
        : new URL('/api/auth/login-gov', req.url);
    login.searchParams.set('returnTo', pathname);
    return NextResponse.redirect(login);
  }

  // Citizen VA surfaces require IAL2 (workforce Okta is IAL1 — block VA reads)
  const citizenPaths = [
    '/claims',
    '/benefits',
    '/service-history',
    '/forms',
    '/facilities',
    '/api/va',
    '/api/cases',
  ];
  const needsIal2 = citizenPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (needsIal2 && session.assurance_level === 'IAL1') {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ ok: false, error: 'IAL2 required' }, { status: 403 });
    }
    return NextResponse.redirect(new URL('/auth/failure-to-proof?reason=ial2_required', req.url));
  }

  const roles = normalizeRoles(session.roles);

  if (
    (pathname.startsWith('/staff') || pathname.startsWith('/api/staff')) &&
    !can(roles, 'access:staff')
  ) {
    return NextResponse.redirect(new URL('/?error=forbidden', req.url));
  }
  if (
    (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) &&
    !can(roles, 'access:admin')
  ) {
    return NextResponse.redirect(new URL('/?error=forbidden', req.url));
  }
  if (
    pathname.startsWith('/api-services') &&
    !can(roles, 'access:staff') &&
    !can(roles, 'access:admin')
  ) {
    return NextResponse.redirect(new URL('/dashboard?error=forbidden', req.url));
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-person-id', session.person_id);
  requestHeaders.set('x-assurance-level', session.assurance_level);
  requestHeaders.set('x-roles', (session.roles ?? []).join(','));
  if (session.plane) requestHeaders.set('x-plane', session.plane);

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: [
    '/dashboard',
    '/dashboard/:path*',
    '/claims',
    '/claims/:path*',
    '/benefits',
    '/benefits/:path*',
    '/service-history',
    '/service-history/:path*',
    '/forms',
    '/forms/:path*',
    '/facilities',
    '/facilities/:path*',
    '/profile',
    '/profile/:path*',
    '/staff',
    '/staff/:path*',
    '/admin',
    '/admin/:path*',
    '/api-services',
    '/api-services/:path*',
    '/api/va/:path*',
    '/api/cases',
    '/api/cases/:path*',
    '/api/staff/:path*',
    '/api/admin/:path*',
    '/api/profile',
    '/api/profile/:path*',
    '/api/learn/:path*',
  ],
};
