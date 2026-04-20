// src/components/ui/CrewDetailModal.tsx
'use client'
import type { CrewPublic } from '@/types'

interface Props {
  crew: CrewPublic
  shortlisted: boolean
  onClose: () => void
  onShortlist: () => void
  onPropose: () => void
}

export default function CrewDetailModal({ crew: c, shortlisted, onClose, onShortlist, onPropose }: Props) {
  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-5"
      onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="bg-card border border-border-light rounded-xl w-full max-w-[500px] max-h-[90vh] overflow-y-auto shadow-2xl animate-[slideUp_0.2s_ease-out]">

        <div className="flex items-start justify-between p-7 pb-0">
          <div>
            <p className="text-[10px] text-accent font-semibold uppercase tracking-[0.15em] mb-1">{c.discipline}</p>
            <h2 className="font-syne font-bold text-[22px] text-white">{c.full_name}</h2>
          </div>
          <button onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/5 flex items-center justify-center text-text-muted hover:bg-red/20 hover:text-red transition-all text-sm mt-1">✕</button>
        </div>

        <div className="p-7 pt-5">
          {/* Work sample placeholders */}
          <div className="grid grid-cols-3 gap-1.5 mb-4">
            {['📺','🎬','🎞'].map((e, i) => (
              <div key={i} className="h-[68px] bg-surface border border-border rounded-lg flex items-center justify-center text-2xl">{e}</div>
            ))}
          </div>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-2.5 mb-4">
            {[
              ['Based', c.region],
              ['Experience', `${c.experience_years} years`],
              ['Union / Guild', c.union_guild ?? '—'],
              ['Availability', c.available ? 'Available Now' : 'Currently Busy'],
            ].map(([label, val]) => (
              <div key={label} className="bg-surface border border-border rounded-lg px-3.5 py-3">
                <div className="text-[9px] text-text-dim uppercase tracking-widest mb-1">{label}</div>
                <div className={`font-syne text-[15px] font-semibold ${label === 'Availability' && c.available ? 'text-green' : 'text-white'}`}>{val}</div>
              </div>
            ))}
          </div>

          <p className="text-[13px] text-text-muted leading-relaxed mb-4">{c.bio}</p>

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5 mb-5">
            {c.prod_types.map(p => (
              <span key={p} className="bg-accent/10 border border-accent/20 text-accent text-[10px] px-2 py-0.5 rounded">{p}</span>
            ))}
            {c.equipment.map(e => (
              <span key={e} className="bg-white/5 border border-border-light text-text-muted text-[10px] px-2 py-0.5 rounded">{e}</span>
            ))}
          </div>

          {c.portfolio_url && (
            <a href={c.portfolio_url} target="_blank" rel="noopener noreferrer"
              className="block text-accent text-[13px] hover:underline mb-4">
              🔗 View IMDb / Portfolio / Showreel →
            </a>
          )}

          <div className="flex gap-2">
            <button onClick={onShortlist}
              className={`flex-1 py-2.5 rounded-md text-[13px] font-medium border transition-all ${
                shortlisted
                  ? 'border-red text-red hover:bg-red hover:text-white'
                  : 'border-border-light text-text-base hover:border-accent hover:text-accent bg-white/5'
              }`}>
              {shortlisted ? '✕ Remove from Shortlist' : '☆ Add to Shortlist'}
            </button>
            <button onClick={onPropose} className="flex-1 btn-primary py-2.5 text-[13px]">
              Send Proposal →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
