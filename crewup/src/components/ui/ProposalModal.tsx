// src/components/ui/ProposalModal.tsx
'use client'
import { useState, useRef } from 'react'
import type { CrewPublic } from '@/types'

const PROJECT_TYPES = ['TV Drama / Series','Documentary','Feature Film','Short Film','TV Commercial / TVC',
  'Podcast Series','Radio Production','Live Broadcast / Event','Corporate / Brand Film','Music Video','Other']
const DURATIONS = ['1–3 days','1 week','2–4 weeks','1–3 months','3–6 months','Series / Long-term']

interface Props {
  crew: CrewPublic
  onClose: () => void
}

export default function ProposalModal({ crew: c, onClose }: Props) {
  const [sender, setSender]     = useState('')
  const [email, setEmail]       = useState('')
  const [projType, setProjType] = useState(PROJECT_TYPES[0])
  const [duration, setDuration] = useState(DURATIONS[0])
  const [brief, setBrief]       = useState('')
  const [startDate, setStartDate] = useState('')
  const [location, setLocation] = useState('')
  const [rateMin, setRateMin]   = useState('')
  const [rateMax, setRateMax]   = useState('')
  const [ratePreview, setRatePreview] = useState<{ match: boolean; message: string } | null>(null)
  const [loading, setLoading]   = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError]       = useState('')
  const debounceRef = useRef<NodeJS.Timeout>()

  async function fetchRatePreview(min: string, max: string) {
    if (!min || !max || +min > +max) return
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      const res = await fetch('/api/proposals/rate-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ crew_id: c.id, budget_min: +min, budget_max: +max }),
      })
      if (res.ok) setRatePreview(await res.json())
    }, 600)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!sender || !email || !brief || !rateMin || !rateMax) {
      setError('Please fill in all required fields.'); return
    }
    setLoading(true); setError('')
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        crew_id: c.id, project_type: projType, duration,
        start_date: startDate, location, brief,
        budget_min: +rateMin, budget_max: +rateMax,
      }),
    })
    setLoading(false)
    if (!res.ok) {
      try {
        const d = await res.json()
        if (d.error === 'Unauthorised') setError('Please sign in to send a proposal.')
        else setError(d.error ?? 'Something went wrong.')
      } catch {
        setError('Something went wrong.')
      }
      return
    }
    setSubmitted(true)
  }

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-5"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-card border border-border-light rounded-xl w-full max-w-[520px] max-h-[92vh] overflow-y-auto shadow-2xl animate-[slideUp_0.2s_ease-out]">
        <div className="flex items-start justify-between p-7 pb-0">
          <div>
            <p className="text-[10px] text-accent font-semibold uppercase tracking-[0.15em] mb-1">Booking Proposal</p>
            <h2 className="font-syne font-bold text-[22px] text-white">{c.full_name} — {c.discipline}</h2>
          </div>
          <button onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/5 flex items-center justify-center text-text-muted hover:bg-red/20 hover:text-red transition-all text-sm mt-1">✕</button>
        </div>

        <div className="p-7 pt-5">
          {submitted ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">✅</div>
              <h3 className="font-syne font-bold text-xl text-white mb-2">Proposal sent!</h3>
              <p className="text-text-muted text-sm">Track the response in your <strong className="text-text-base">Bookings</strong> tab.</p>
              <button onClick={onClose} className="btn-primary mt-6">Done</button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              {/* Privacy notice */}
              <div className="bg-accent/8 border border-accent/20 rounded-lg px-4 py-3 flex gap-2.5 text-[12px] text-text-muted">
                <span className="text-base">🔒</span>
                <span>Your budget range is <strong className="text-text-base">never shared</strong> with the crew member. CrewUp uses it to set the highest fair rate automatically.</span>
              </div>

              <Field label="Production Company / Broadcaster">
                <input className="input-base" placeholder="e.g. Fremantle UK, BBC Studios"
                  value={sender} onChange={e => setSender(e.target.value)} required />
              </Field>
              <Field label="Contact Email">
                <input type="email" className="input-base" placeholder="production@company.co.uk"
                  value={email} onChange={e => setEmail(e.target.value)} required />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Production Type">
                  <select className="input-base appearance-none bg-surface pr-8" value={projType} onChange={e => setProjType(e.target.value)}>
                    {PROJECT_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                </Field>
                <Field label="Duration">
                  <select className="input-base appearance-none bg-surface pr-8" value={duration} onChange={e => setDuration(e.target.value)}>
                    {DURATIONS.map(d => <option key={d}>{d}</option>)}
                  </select>
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Budget Min Day Rate (£)">
                  <input type="number" className="input-base" placeholder="300" min={0} step={25}
                    value={rateMin} onChange={e => { setRateMin(e.target.value); fetchRatePreview(e.target.value, rateMax) }} required />
                </Field>
                <Field label="Budget Max Day Rate (£)">
                  <input type="number" className="input-base" placeholder="700" min={0} step={25}
                    value={rateMax} onChange={e => { setRateMax(e.target.value); fetchRatePreview(rateMin, e.target.value) }} required />
                </Field>
              </div>

              {ratePreview && (
                <div className={`rounded-lg px-4 py-3 text-[12px] leading-relaxed border ${
                  ratePreview.match
                    ? 'bg-green/10 border-green/25 text-green'
                    : 'bg-amber/10 border-amber/25 text-amber'
                }`}>
                  {ratePreview.match ? '✦' : '⚠'} {ratePreview.message}
                </div>
              )}

              <Field label="Project Brief">
                <textarea className="input-base min-h-[100px] resize-y"
                  placeholder="Describe the production, role details, shooting location, kit requirements…"
                  value={brief} onChange={e => setBrief(e.target.value)} required />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Shoot Start Date">
                  <input className="input-base" placeholder="e.g. 10 July 2025 / ASAP"
                    value={startDate} onChange={e => setStartDate(e.target.value)} />
                </Field>
                <Field label="Location">
                  <input className="input-base" placeholder="e.g. Leeds, Bristol, Remote"
                    value={location} onChange={e => setLocation(e.target.value)} />
                </Field>
              </div>

              {error && (
                <p className="text-red text-sm bg-red/10 border border-red/20 rounded-md px-3 py-2">{error}</p>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full mt-1">
                {loading ? 'Sending…' : 'Send Proposal →'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[10px] text-text-muted uppercase tracking-[0.1em] font-medium mb-1.5">{label}</label>
      {children}
    </div>
  )
}
