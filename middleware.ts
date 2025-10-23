import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const PUBLIC = [
  '/', '/login', '/signup', '/privacy', '/terms',
  '/forgot-password', '/reset-password', '/auth/confirm'
];

function matches(pathname: string, route: string) {
  if (route === '/') return pathname === '/';
  return pathname === route || pathname.startsWith(route + '/');
}

export async function middleware(req: NextRequest) {
  // Allow API routes and webhook endpoints to bypass auth middleware
  if (req.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.next();
  }
  if (req.nextUrl.pathname === '/stripe-webhook') {
    return NextResponse.next();
  }
  if (req.nextUrl.pathname.startsWith('/_next/')) {
    return NextResponse.next();
  }
  const isPublic = PUBLIC.some((r) => matches(req.nextUrl.pathname, r));
  let res = NextResponse.next();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: {
        name: 'nyfic.auth',
      },
      cookies: {
        get: (name: string) => {
          const cookie = req.cookies.get(name);
          return cookie ? cookie.value : undefined;
        },
        set: (name: string, value: string, options?: { [key: string]: any }) => {
          res.cookies.set(name, value, options);
        },
        remove: (name: string, options?: { [key: string]: any }) => {
          res.cookies.set(name, '', { ...options, maxAge: 0 });
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  const onDashboard = req.nextUrl.pathname === '/dashboard';
  const onRoot = req.nextUrl.pathname === '/';

  if (user && isPublic && !onDashboard) {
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
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)',
  ],
};
