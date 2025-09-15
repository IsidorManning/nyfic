import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs'

export async function middleware(req: NextRequest) {
  // Skip static/public
  if (
    req.nextUrl.pathname.startsWith('/_next') ||
    req.nextUrl.pathname.startsWith('/static') ||
    req.nextUrl.pathname.startsWith('/favicon.ico') ||
    req.nextUrl.pathname.startsWith('/public')
  ) {
    return NextResponse.next()
  }

  // IMPORTANT: single mutable response object
  let res = NextResponse.next()

  try {
    const supabase = createMiddlewareClient({ req, res })

    // getUser() will refresh tokens if needed and set cookies on `res`
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    console.log(user)

    if (error && error.name !== 'AuthSessionMissingError') {
      console.error('Error getting user in middleware:', error)
      return res
    }

    // Public routes
    const publicRoutes = [
      '/',
      '/login',
      '/signup',
      '/privacy',
      '/terms',
      '/forgot-password',
      '/reset-password',
      '/auth/callback',
    ]
    const isPublicRoute = publicRoutes.some((route) =>
      req.nextUrl.pathname.startsWith(route)
    )

    // If authenticated and on a public route -> send to dashboard
    if (user && isPublicRoute) {
      console.log('Authenticated user on public route, redirecting to /dashboard')
      const url = new URL('/dashboard', req.url)
      res = NextResponse.redirect(url)
      return res
    }

    // If not authenticated and trying to access a protected route -> send home
    if (!user && !isPublicRoute) {
      console.log('Unauthenticated user on protected route, redirecting to /')
      const url = new URL('/', req.url)
      res = NextResponse.redirect(url)
      return res
    }

    // Otherwise continue
    return res
  } catch (e) {
    console.error('Middleware error:', e)
    return res
  }
}

export const config = {
  matcher: [
    // exclude static/image/favicon/public
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
    // (Optionally) ensure auth callback is handled but not blocked by static rule:
    // '/auth/callback',
  ],
}
