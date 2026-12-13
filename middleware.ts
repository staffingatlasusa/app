import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Admin routes — separate JWT auth (admin_session cookie)
  if (pathname.startsWith('/admin')) {
    if (pathname.startsWith('/admin/login')) return NextResponse.next()
    const token = request.cookies.get('admin_session')?.value
    if (!token) return NextResponse.redirect(new URL('/admin/login', request.url))
    // Verify signature + expiry here (jose runs on Edge). Admin pages rely on this check.
    const secret = process.env.ADMIN_JWT_SECRET
    if (!secret) return NextResponse.redirect(new URL('/admin/login', request.url))
    try {
      await jwtVerify(token, new TextEncoder().encode(secret))
    } catch {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
    return NextResponse.next()
  }

  // Platform routes — Supabase session auth
  let supabaseResponse = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const isAuth = pathname.startsWith('/login') || pathname.startsWith('/signup')
  // Routes reachable without a platform session. /api/admin/* checks the admin JWT itself;
  // the Stripe webhook verifies its signature; /api/contractors/public feeds staffingatlas.com/talent.
  const isPublic = pathname === '/' || isAuth
    || pathname.startsWith('/reset-password')
    || pathname.startsWith('/api/auth')
    || pathname.startsWith('/api/admin')
    || pathname === '/api/stripe/webhook'
    || pathname === '/api/contractors/public'
    || pathname === '/robots.txt'

  if (!user && !isPublic) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  if (user && isAuth) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
