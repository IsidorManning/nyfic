import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';

// Add a test log at the very start
console.log('🔄 Middleware file loaded');

export async function middleware(req) {
  console.log('🔒 Middleware executing for path:', req.nextUrl.pathname);

  // Skip middleware for static files and public assets
  if (
    req.nextUrl.pathname.startsWith('/_next') ||
    req.nextUrl.pathname.startsWith('/static') ||
    req.nextUrl.pathname.startsWith('/favicon.ico') ||
    req.nextUrl.pathname.startsWith('/public')
  ) {
    console.log('⏭️ Skipping middleware for static file');
    return NextResponse.next();
  }

  try {
    // Create a response object
    const res = NextResponse.next();
    
    // Create Supabase client
    const supabase = createMiddlewareClient({ req, res });
    
    // Get the session
    const { data: { session }, error } = await supabase.auth.getSession();

    if (error) {
      console.error('❌ Error getting session:', error);
      return res;
    }

    // Define public routes that don't require authentication
    const publicRoutes = ['/', '/login', '/signup'];
    const isPublicRoute = publicRoutes.includes(req.nextUrl.pathname);

    // Debug logging
    console.log('=== DEBUG VALUES ===');
    console.log('Session object:', JSON.stringify(session, null, 2));
    console.log('Is session null?', session === null);
    console.log('Is session undefined?', session === undefined);
    console.log('Current path:', req.nextUrl.pathname);
    console.log('Is public route?', isPublicRoute);
    console.log('!session value:', !session);
    console.log('!isPublicRoute value:', !isPublicRoute);
    console.log('Final condition (!session && !isPublicRoute):', !session && !isPublicRoute);
    console.log('===================');

    // Redirect authenticated users away from public pages
    if (session && isPublicRoute) {
      console.log('➡️ Authenticated user on public route, redirecting to dashboard');
      return NextResponse.redirect(new URL('/dashboard', req.url));
    }

    // If user is not signed in and trying to access a protected route
    if (!session && !isPublicRoute) {
      console.log('⚠️ Unauthenticated user trying to access protected route, redirecting to landing');
      return NextResponse.redirect(new URL('/', req.url));
    }

    // For all other cases (logged in users or public routes), allow the request
    console.log('Middleware check passed, proceeding with request');
    return res;
  } catch (error) {
    console.error('Middleware error:', error);
    // In case of error, allow the request to proceed
    return NextResponse.next();
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
}; 