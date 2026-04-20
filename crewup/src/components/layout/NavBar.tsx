// src/components/layout/NavBar.tsx
'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createBrowserClient } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'

export default function NavBar({ user }: { user: User | null }) {
  const pathname = usePathname()
  const router   = useRouter()
  const supabase = createBrowserClient()

  async function signOut() {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const links = [
    { href: '/',           label: 'Find Crew' },
    { href: '/shortlist',  label: 'Shortlist' },
    { href: '/bookings',   label: 'Bookings' },
    { href: '/profile',    label: 'Join as Crew' },
  ]

  return (
    <nav className="bg-surface border-b border-border px-10 flex items-center justify-between h-[60px] sticky top-0 z-50">
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2">
        <div className="w-7 h-7 bg-accent rounded-md flex items-center justify-center text-sm">🎬</div>
        <span className="font-syne font-extrabold text-[19px] text-white">
          CrewUp<span className="text-accent">.</span>
        </span>
      </Link>

      {/* Nav tabs */}
      <div className="flex gap-0.5">
        {links.map(({ href, label }) => {
          const active = pathname === href
          return (
            <Link
              key={href}
              href={href}
              className={`px-4 py-1.5 rounded-md text-[11px] font-medium uppercase tracking-wider transition-all ${
                active
                  ? 'bg-accent text-ink font-semibold'
                  : 'text-text-muted hover:text-text-base'
              }`}
            >
              {label}
            </Link>
          )
        })}
      </div>

      {/* Auth */}
      <div className="flex items-center gap-3">
        {user ? (
          <button
            onClick={signOut}
            className="text-text-muted text-xs hover:text-red transition-colors"
          >
            Sign out
          </button>
        ) : (
          <>
            <Link href="/auth/login" className="text-text-muted text-xs hover:text-text-base transition-colors">
              Sign in
            </Link>
            <Link href="/auth/signup" className="btn-primary text-xs px-3 py-1.5">
              Sign up
            </Link>
          </>
        )}
      </div>
    </nav>
  )
}
