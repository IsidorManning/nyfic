import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

// Every route that should skip auth check
const PUBLIC = [
  '/', '/login', '/signup', '/privacy', '/terms', '/pricing',
  '/forgot-password', '/reset-password', '/auth/confirm'
];

// Authenticated users should only be bounced away from routes meant for
// onboarding/auth flows. Other "public" marketing pages need to remain
// reachable even after login so users can view pricing/terms and upgrade.
const AUTH_ONLY_REDIRECTS = [
  '/', '/login', '/signup', '/forgot-password', '/reset-password', '/auth/confirm'
];

function matches(pathname: string, route: string) {
  if (route === '/') return pathname === '/';
  return pathname === route || pathname.startsWith(route + '/');
}

export async function middleware(req: NextRequest) {
  // Bypass auth for API, webhook, and Next internals
  if (req.nextUrl.pathname.startsWith('/api/')) return NextResponse.next();
  if (req.nextUrl.pathname === '/stripe-webhook') return NextResponse.next();
  if (req.nextUrl.pathname.startsWith('/_next/')) return NextResponse.next();

  const isPublic = PUBLIC.some((r) => matches(req.nextUrl.pathname, r));
  const shouldRedirectWhenAuthed = AUTH_ONLY_REDIRECTS.some((r) => matches(req.nextUrl.pathname, r));
  const isSignedOutRequest = req.nextUrl.searchParams.get('signedOut') === '1';
  const res = NextResponse.next();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      // If you name your auth cookie, keep doing so:
      cookieOptions: { name: 'nyfic.auth' },

      cookies: {
        getAll() {
          // NextRequest.cookies.getAll(): { name: string; value: string }[]
          return req.cookies.getAll().map(({ name, value }) => ({ name, value }));
        },
        setAll(cookies: { name: string; value: string; options?: Record<string, any> }[]) {
          cookies.forEach(({ name, value, options }) => {
            if (options) {
              res.cookies.set({ name, value, ...options });
            } else {
              res.cookies.set(name, value);
            }
          });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  const onDashboard = req.nextUrl.pathname === '/dashboard';
  const onRoot = req.nextUrl.pathname === '/';

  if (user && shouldRedirectWhenAuthed && !onDashboard && !isSignedOutRequest) {
    const rd = NextResponse.redirect(new URL('/dashboard', req.url));
    res.headers.forEach((v, k) => rd.headers.append(k, v));
    return rd;
  }

  if (!user && !isPublic && !onRoot) {
    const rd = NextResponse.redirect(new URL('/', req.url));
    res.headers.forEach((v, k) => rd.headers.append(k, v));
    return rd;
  }

  return res;
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|assets|images|logos).*)',
  ],
};
