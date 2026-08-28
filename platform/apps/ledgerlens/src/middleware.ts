import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Define which routes require authentication
const protectedRoutes = [
  '/dashboard',
  '/ledger',
  '/activity',
  '/profile',
  '/settings',
  '/workspace',
  '/transactions',
  '/forecast',
  '/budget',
  '/goals',
  '/api/ledger',
  '/api/activity',
  '/api/profile',
];

// Define admin-only routes
const adminRoutes = [
  '/admin',
  '/api/admin',
];

// Define public routes (accessible without auth)
const publicRoutes = [
  '/',
  '/features',
  '/about',
  '/contact',
  '/login',
  '/auth/error',
  '/api/auth',
];

function pathStartsWith(pathname: string, route: string) {
  if (route === '/') return pathname === '/';
  return pathname === route || pathname.startsWith(`${route}/`);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if it's an API route
  const isApiRoute = pathname.startsWith('/api');
  
  // Check if it's an admin route
  const isAdminRoute = adminRoutes.some((route) => pathStartsWith(pathname, route));
  const isProtectedRoute = protectedRoutes.some((route) => pathStartsWith(pathname, route));
  const isPublicRoute = publicRoutes.some((route) => pathStartsWith(pathname, route));

  // Get the user's authentication token
  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  });

  // Check if user is admin
  const userRoles = (token?.roles as string[]) || [];
  const isAdmin = userRoles.includes('admin');

  // If user is authenticated
  if (token) {
    // Admin bypass: Admins can access ALL routes
    if (isAdmin) {
      if (pathname === '/login') {
        const callback = request.nextUrl.searchParams.get('callbackUrl');
        const isDemo = Boolean(token.isDemo);
        const dest = callback || (isDemo ? '/workspace' : '/admin');
        return NextResponse.redirect(new URL(dest, request.url));
      }
      return NextResponse.next();
    }

    // Logged-in users skip /login. Demo sessions land in the workspace so
    // routing tests start on the app, not the admin panel.
    if (pathname === '/login') {
      const callback = request.nextUrl.searchParams.get('callbackUrl');
      const isDemo = Boolean(token.isDemo);
      const dest = callback || (isAdmin && !isDemo ? '/admin' : '/workspace');
      return NextResponse.redirect(new URL(dest, request.url));
    }

    // Block access to admin routes for non-admins
    if (isAdminRoute) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }

    // Allow access to all other routes
    return NextResponse.next();
  }

  // If user is NOT authenticated
  if (!token) {
    // Allow access to public routes
    if (isPublicRoute) {
      return NextResponse.next();
    }

    // Block access to admin routes
    if (isAdminRoute) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('callbackUrl', pathname);
      loginUrl.searchParams.set('error', 'AdminAccessRequired');
      return NextResponse.redirect(loginUrl);
    }

    // Redirect to login for protected routes
    if (isProtectedRoute) {
      const loginUrl = new URL('/login', request.url);
      // Store the original URL to redirect back after login
      loginUrl.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Default: allow access
  return NextResponse.next();
}

// Configure which paths the middleware runs on
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
