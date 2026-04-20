// src/app/auth/login/page.tsx
'use client'
import { useState } from 'react'
import { createBrowserClient } from '@/lib/supabase'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const supabase = createBrowserClient()
  const router = useRouter()
  const params = useSearchParams()
  const next = params.get('next') ?? '/'

  const [email, setEmail]     = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const [magicSent, setMagicSent] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { setError(error.message); setLoading(false); return }
    router.push(next)
    router.refresh()
  }

  async function handleMagicLink() {
    if (!email) { setError('Enter your email first'); return }
    setLoading(true); setError('')
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${next}` },
    })
    if (error) { setError(error.message) }
    else { setMagicSent(true) }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center text-base">🎬</div>
          <span className="font-syne font-extrabold text-xl text-white">CrewUp<span className="text-accent">.</span></span>
        </div>

        <div className="bg-card border border-border rounded-xl p-8">
          <h1 className="font-syne font-bold text-2xl text-white mb-1">Sign in</h1>
          <p className="text-text-muted text-sm mb-6">
            Don't have an account?{' '}
            <Link href="/auth/signup" className="text-accent hover:underline">Sign up free</Link>
          </p>

          {magicSent ? (
            <div className="bg-green/10 border border-green/20 rounded-lg p-4 text-green text-sm">
              ✓ Magic link sent to <strong>{email}</strong>. Check your inbox.
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-[11px] text-text-muted uppercase tracking-widest mb-1.5">Email</label>
                <input
                  type="email" required value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="input-base"
                  placeholder="you@company.co.uk"
                />
              </div>
              <div>
                <label className="block text-[11px] text-text-muted uppercase tracking-widest mb-1.5">Password</label>
                <input
                  type="password" required value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="input-base"
                  placeholder="••••••••"
                />
              </div>

              {error && (
                <p className="text-red text-sm bg-red/10 border border-red/20 rounded-md px-3 py-2">{error}</p>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
                {loading ? 'Signing in…' : 'Sign In'}
              </button>

              <div className="relative my-2">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                <div className="relative text-center text-xs text-text-dim bg-card px-2 w-fit mx-auto">or</div>
              </div>

              <button
                type="button" onClick={handleMagicLink} disabled={loading}
                className="btn-ghost w-full border border-border"
              >
                Send magic link
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
