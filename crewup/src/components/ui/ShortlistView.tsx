// src/components/ui/ShortlistView.tsx
'use client'
import { useState } from 'react'
import type { CrewPublic } from '@/types'
import ProposalModal from './ProposalModal'

interface Props {
  shortlist: Array<{ id: string; crew: CrewPublic }>
  userId: string
}

export default function ShortlistView({ shortlist: initial }: Props) {
  const [list, setList]   = useState(initial)
  const [target, setTarget] = useState<CrewPublic | null>(null)

  async function remove(entryId: string) {
    const res = await fetch(`/api/shortlist/${entryId}`, { method: 'DELETE' })
    if (!res.ok) return
    setList(prev => prev.filter(x => x.id !== entryId))
  }

  if (!list.length) return (
    <div className="text-center py-20 text-text-muted">
      <div className="text-5xl mb-4 opacity-20">☆</div>
      <h3 className="font-syne text-xl text-text-base mb-2">Nothing shortlisted yet</h3>
      <p>Browse <a href="/" className="text-accent hover:underline">Find Crew</a> and save the talent you want.</p>
    </div>
  )

  return (
    <>
      <div className="flex flex-col gap-3">
        {list.map(({ id, crew: c }) => (
          <div key={id} className="bg-card border border-border rounded-xl px-5 py-4 flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-card-hover flex items-center justify-center text-2xl shrink-0">
              🎬
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-syne font-bold text-[16px] text-white">{c.full_name}</h3>
              <p className="text-[10px] text-accent font-semibold uppercase tracking-wider">{c.discipline}</p>
              <p className="text-[12px] text-text-muted mt-0.5">
                📍 {c.region} · {c.experience_years} yrs ·{' '}
                <span className={c.available ? 'text-green' : 'text-text-muted'}>{c.available ? 'Available' : 'Busy'}</span>
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => setTarget(c)} className="btn-primary text-xs px-3 py-2">Send Proposal →</button>
              <button onClick={() => remove(id)} className="btn-danger text-xs px-3 py-2">Remove</button>
            </div>
          </div>
        ))}
      </div>

      {target && <ProposalModal crew={target} onClose={() => setTarget(null)} />}
    </>
  )
}
