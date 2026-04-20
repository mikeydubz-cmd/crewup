// src/components/ui/CrewCard.tsx
'use client'
import type { CrewPublic } from '@/types'

const BG_PALETTE = ['#1a1a2e','#1a2a1a','#2a1a1a','#1a2226','#221a2a','#261e14','#14261e','#201a26']
const EMOJI_MAP: Record<string, string> = {
  'Director': '🎬', 'Producer': '📋', 'Executive Producer': '🎯',
  'Director of Photography': '📷', 'Camera Operator': '🎥',
  'Film Editor': '✂️', 'Colourist': '🎨', 'VFX Artist': '🌌',
  'Motion Graphics Designer': '⚡', 'Compositor': '🔮',
  'Production Sound Mixer': '🎚', 'Sound Designer': '🔊', 'Boom Operator': '🎤',
  'Gaffer': '💡', 'Grip': '🔧', 'Spark / Electrician': '⚡',
  'Podcast Producer': '🎙', 'Radio Producer': '📻', 'Audio Engineer': '🎛',
  'Scriptwriter': '✍️', 'Runner': '🏃', 'Researcher': '🔍',
  'Line Producer': '📊', 'Production Manager': '🗂', 'Production Coordinator': '📌',
}

interface Props {
  crew: CrewPublic
  shortlisted: boolean
  onToggleShortlist: () => void
  onViewDetail: () => void
  onPropose: () => void
}

export default function CrewCard({ crew: c, shortlisted, onToggleShortlist, onViewDetail, onPropose }: Props) {
  const bgColor = BG_PALETTE[c.id.charCodeAt(0) % BG_PALETTE.length]
  const emoji = EMOJI_MAP[c.discipline] ?? '🎬'

  return (
    <div
      onClick={onViewDetail}
      className={`bg-card border rounded-xl overflow-hidden cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-2xl hover:bg-card-hover relative ${
        shortlisted ? 'border-accent' : 'border-border hover:border-border-light'
      }`}
    >
      {shortlisted && (
        <div className="absolute top-2.5 right-2.5 bg-accent text-ink text-[9px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded z-10">
          Shortlisted
        </div>
      )}

      {/* Banner */}
      <div className="h-[108px] flex items-center justify-center text-4xl relative" style={{ background: bgColor }}>
        <span>{emoji}</span>
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent px-3 pb-2 pt-4">
          <span className="text-[9px] text-white/50 uppercase tracking-widest font-medium">{c.department}</span>
        </div>
      </div>

      {/* Body */}
      <div className="px-4 pt-3.5 pb-4">
        <div className="text-[10px] text-accent font-semibold uppercase tracking-widest mb-0.5">{c.discipline}</div>
        <div className="font-syne font-bold text-[16px] text-white mb-0.5">{c.full_name}</div>
        <div className="text-[11px] text-text-muted mb-2">📍 {c.region}</div>
        <p className="text-[12px] text-text-muted leading-[1.5] mb-3 line-clamp-2">{c.bio}</p>

        {/* Tags */}
        <div className="flex flex-wrap gap-1 mb-3">
          {c.prod_types.slice(0,2).map(p => (
            <span key={p} className="bg-accent/10 border border-accent/20 text-accent text-[10px] px-1.5 py-0.5 rounded">{p}</span>
          ))}
          {c.equipment.slice(0,2).map(e => (
            <span key={e} className="bg-white/5 border border-border-light text-text-muted text-[10px] px-1.5 py-0.5 rounded">{e}</span>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-2.5 border-t border-border">
          <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${c.available ? 'bg-green/10 text-green' : 'bg-white/5 text-text-muted'}`}>
            {c.available ? '● Available' : '● Busy'}
          </span>
          <div className="flex gap-1.5" onClick={e => e.stopPropagation()}>
            <button
              onClick={onToggleShortlist}
              className={`text-[11px] px-2.5 py-1 rounded border transition-all ${
                shortlisted
                  ? 'border-red text-red hover:bg-red hover:text-white'
                  : 'border-border-light text-text-muted hover:border-accent hover:text-accent'
              }`}
            >
              {shortlisted ? '✕' : '☆'}
            </button>
            <button
              onClick={onPropose}
              className="bg-accent text-ink text-[11px] font-semibold px-3 py-1 rounded hover:bg-accent-hover transition-colors"
            >
              Propose →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
