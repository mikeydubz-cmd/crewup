// src/lib/supabase.ts
// ─────────────────────────────────────────────────────────────
// Two Supabase clients:
//   createBrowserClient  — used in Client Components
//   createServerClient   — used in Server Components, Route Handlers, Middleware
// ─────────────────────────────────────────────────────────────

import { createBrowserClient as _createBrowserClient } from '@supabase/ssr'
import { createServerClient as _createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/types'

const supabaseUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// ── Browser client (singleton pattern) ───────────────────────
export function createBrowserClient() {
  return _createBrowserClient<Database>(supabaseUrl, supabaseAnon)
}

// ── Server client (reads cookies for auth) ───────────────────
export function createServerClient() {
  const cookieStore = cookies()

  return _createServerClient<Database>(supabaseUrl, supabaseAnon, {
    cookies: {
      getAll()          { return cookieStore.getAll() },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch {
          // setAll called from a Server Component — safe to ignore
        }
      },
    },
  })
}

// ── Service-role client — SERVER ONLY ────────────────────────
// Used in Route Handlers that need to bypass RLS (e.g. rate matching)
export function createServiceClient() {
  const { createClient } = require('@supabase/supabase-js')
  return createClient<Database>(
    supabaseUrl,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  )
}
