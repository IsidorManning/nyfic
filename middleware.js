import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';
import { NextResponse } from 'next/server';
import logger from './lib/logger';

// Log when the middleware file loads so we know it's being executed
logger.info('Middleware file loaded');

export async function middleware(req) {
  logger.debug('Middleware executing for path:', { path: req.nextUrl.pathname });
  // Skip middleware for static files and public assets
  if (
    req.nextUrl.pathname.startsWith('/_next') ||
    req.nextUrl.pathname.startsWith('/static') ||
    req.nextUrl.pathname.startsWith('/favicon.ico') ||
    req.nextUrl.pathname.startsWith('/public')
  ) {
    logger.debug('Skipping middleware for static file');
    return NextResponse.next();
  }

  try {
    // Create a response object
    const res = NextResponse.next();

    // Create Supabase client
    const supabase = createMiddlewareClient({ req, res });

    // Attempt to fetch the current session and user
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error && error.name !== 'AuthSessionMissingError') {
      // Supabase throws an AuthSessionMissingError when no session cookie is
      // present. This is expected for logged out users, so don't treat it as an
      // error. Only log unexpected errors.
      console.error('Error getting user:', error);
      return res;
    }

    // Define public routes that don't require authentication
    const publicRoutes = ['/', '/login', '/signup', '/privacy', '/forgot-password', '/reset-password'];
    const isPublicRoute = publicRoutes.some((route) => req.nextUrl.pathname.startsWith(route));
    // Redirect authenticated users away from public pages
    if (user && isPublicRoute) {
      const lastPage = req.cookies.get('lastVisited')?.value || '/';
      logger.info('Unauthenticated user trying to access protected route, redirecting to last visited', { lastPage });
      return NextResponse.redirect(new URL(lastPage, req.url));
    }


    // If user is not signed in and trying to access a protected route
    if (!user && !isPublicRoute) {
      logger.info('Unauthenticated user trying to access protected route, redirecting to landing');
      return NextResponse.redirect(new URL('/', req.url));
    }

    // For all other cases (logged in users or public routes), allow the request
    logger.debug('Middleware check passed, proceeding with request');
    return res;
  } catch (error) {
    logger.error('Middleware error', { error });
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