// src/middleware.ts
// Refreshes Supabase session on every request
// Protects /shortlist, /bookings, /profile from unauthenticated access

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient as _create } from '@supabase/ssr'

const PROTECTED = ['/shortlist', '/bookings', '/profile']

export async function middleware(req: NextRequest) {
  let response = NextResponse.next({ request: req })

  const supabase = _create(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll:  () => req.cookies.getAll(),
        setAll: (cookies) => {
          cookies.forEach(({ name, value, options }) => {
            req.cookies.set(name, value)
            response.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  const path = req.nextUrl.pathname
  const isProtected = PROTECTED.some(p => path.startsWith(p))

  if (isProtected && !user) {
    const loginUrl = req.nextUrl.clone()
    loginUrl.pathname = '/auth/login'
    loginUrl.searchParams.set('next', path)
    return NextResponse.redirect(loginUrl)
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
