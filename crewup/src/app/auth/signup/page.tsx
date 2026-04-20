// src/app/auth/signup/page.tsx
'use client'
import { useState } from 'react'
import { createBrowserClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SignupPage() {
  const supabase = createBrowserClient()
  const router   = useRouter()

  const [role, setRole]         = useState<'hirer' | 'crew'>('hirer')
  const [name, setName]         = useState('')
  const [company, setCompany]   = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError('')

    const { data, error: signupError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { role, full_name: name, company_name: company },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    })

    if (signupError) { setError(signupError.message); setLoading(false); return }

    // Update profile with name / company
    if (data.user) {
      const { error: upsertError } = await supabase.from('profiles').upsert({
        id: data.user.id,
        role,
        full_name: name,
        company_name: role === 'hirer' ? company : null,
        email,
      })
      if (upsertError) { setError(upsertError.message); setLoading(false); return }
    }

    // Crew → go to profile setup; hirers → go to search
    router.push(role === 'crew' ? '/profile' : '/')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center text-base">🎬</div>
          <span className="font-syne font-extrabold text-xl text-white">CrewUp<span className="text-accent">.</span></span>
        </div>

        <div className="bg-card border border-border rounded-xl p-8">
          <h1 className="font-syne font-bold text-2xl text-white mb-1">Create account</h1>
          <p className="text-text-muted text-sm mb-6">
            Already have one?{' '}
            <Link href="/auth/login" className="text-accent hover:underline">Sign in</Link>
          </p>

          {/* Role toggle */}
          <div className="flex gap-2 mb-5 bg-surface rounded-lg p-1">
            {(['hirer', 'crew'] as const).map(r => (
              <button
                key={r} type="button"
                onClick={() => setRole(r)}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${
                  role === r ? 'bg-accent text-ink font-semibold' : 'text-text-muted hover:text-text-base'
                }`}
              >
                {r === 'hirer' ? '🎬 I hire crew' : '🎙 I am crew'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <label className="block text-[11px] text-text-muted uppercase tracking-widest mb-1.5">
                {role === 'hirer' ? 'Your Name' : 'Full Name'}
              </label>
              <input type="text" required value={name} onChange={e => setName(e.target.value)}
                className="input-base" placeholder="Jamie Okafor" />
            </div>

            {role === 'hirer' && (
              <div>
                <label className="block text-[11px] text-text-muted uppercase tracking-widest mb-1.5">
                  Company / Production Company
                </label>
                <input type="text" value={company} onChange={e => setCompany(e.target.value)}
                  className="input-base" placeholder="e.g. Fremantle UK" />
              </div>
            )}

            <div>
              <label className="block text-[11px] text-text-muted uppercase tracking-widest mb-1.5">Email</label>
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)}
                className="input-base" placeholder="you@company.co.uk" />
            </div>
            <div>
              <label className="block text-[11px] text-text-muted uppercase tracking-widest mb-1.5">Password</label>
              <input type="password" required minLength={8} value={password}
                onChange={e => setPassword(e.target.value)}
                className="input-base" placeholder="Min 8 characters" />
            </div>

            {error && (
              <p className="text-red text-sm bg-red/10 border border-red/20 rounded-md px-3 py-2">{error}</p>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full mt-1">
              {loading ? 'Creating account…' : 'Create Account'}
            </button>

            <p className="text-text-dim text-xs text-center">
              By signing up you agree to our Terms & Privacy Policy.
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
