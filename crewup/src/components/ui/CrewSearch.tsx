// src/components/ui/CrewSearch.tsx
'use client'
import { useState, useCallback } from 'react'
import type { CrewPublic } from '@/types'
import CrewCard from './CrewCard'
import CrewDetailModal from './CrewDetailModal'
import ProposalModal from './ProposalModal'

const REGIONS     = ['London','South East','Midlands','North England','Scotland','Wales','Remote / Travel','International']
const PROD_TYPES  = ['TV Drama','Documentary','Film','Advertising','Podcast','Radio','Live Events','Corporate','Music Video']
const EQUIPMENT   = ['ARRI','RED','Sony FX','Avid','Premiere Pro','DaVinci Resolve','After Effects','Pro Tools','Nuke','Cinema 4D']

const DISCIPLINES = [
  { group: 'Direction & Production',  roles: ['Director','Producer','Executive Producer','Line Producer','Production Manager','Production Coordinator','Runner'] },
  { group: 'Camera & Lighting',       roles: ['Director of Photography','Camera Operator','1st AC / Focus Puller','Gaffer','Spark / Electrician','Grip'] },
  { group: 'Sound',                   roles: ['Production Sound Mixer','Boom Operator','Sound Designer','Dubbing Mixer'] },
  { group: 'Editing & Post',          roles: ['Film Editor','Colourist','VFX Artist','Motion Graphics Designer','Compositor'] },
  { group: 'Podcast & Radio',         roles: ['Podcast Producer','Radio Producer','Audio Engineer'] },
  { group: 'Other',                   roles: ['Scriptwriter','Researcher','Production Designer','Casting Director'] },
]

interface Props {
  initialCrew: CrewPublic[]
  userId?: string
}

export default function CrewSearch({ initialCrew, userId }: Props) {
  const [crew, setCrew]               = useState<CrewPublic[]>(initialCrew)
  const [loading, setLoading]         = useState(false)
  const [fetchError, setFetchError]   = useState('')
  const [shortlist, setShortlist]     = useState<string[]>([])
  const [detailCrew, setDetailCrew]   = useState<CrewPublic | null>(null)
  const [proposalTarget, setProposalTarget] = useState<CrewPublic | null>(null)

  // Filter state
  const [discipline, setDiscipline] = useState('')
  const [maxExp, setMaxExp]         = useState(20)
  const [minRate, setMinRate]       = useState(150)
  const [maxRate, setMaxRate]       = useState(2000)
  const [regions, setRegions]       = useState<string[]>([])
  const [prodTypes, setProdTypes]   = useState<string[]>([])
  const [equipment, setEquipment]   = useState<string[]>([])

  const toggleArr = (arr: string[], val: string) =>
    arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val]

  const search = useCallback(async (overrides?: Record<string, unknown>) => {
    setLoading(true)
    setFetchError('')
    const params = new URLSearchParams()
    const disc = (overrides?.discipline ?? discipline) as string
    const me   = (overrides?.maxExp    ?? maxExp)    as number
    const mn   = (overrides?.minRate   ?? minRate)   as number
    const mx   = (overrides?.maxRate   ?? maxRate)   as number
    const reg  = (overrides?.regions   ?? regions)   as string[]
    const pt   = (overrides?.prodTypes ?? prodTypes) as string[]
    const eq   = (overrides?.equipment ?? equipment) as string[]

    if (disc)       params.set('discipline', disc)
    if (me < 20)    params.set('max_exp', String(me))
    if (reg.length) params.set('region', reg.join(','))
    if (pt.length)  params.set('prod_types', pt.join(','))
    if (eq.length)  params.set('equipment', eq.join(','))

    try {
      const res  = await fetch(`/api/crew?${params}`)
      if (!res.ok) { setFetchError('Failed to load crew. Please try again.'); return }
      const data = await res.json()
      setCrew(data.crew as CrewPublic[])
    } catch {
      setFetchError('Failed to load crew. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [discipline, maxExp, minRate, maxRate, regions, prodTypes, equipment])

  function reset() {
    setDiscipline(''); setMaxExp(20); setMinRate(150); setMaxRate(2000)
    setRegions([]); setProdTypes([]); setEquipment([])
    setCrew(initialCrew)
  }

  function toggleShortlist(id: string) {
    setShortlist(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  return (
    <>
      <div className="grid" style={{ gridTemplateColumns: '272px 1fr' }}>
        {/* ── FILTERS ── */}
        <aside className="bg-surface border-r border-border px-5 py-6 sticky top-[60px] h-[calc(100vh-60px)] overflow-y-auto">
          <h2 className="font-syne font-bold text-sm text-white uppercase tracking-wider mb-5 pb-3 border-b border-border">
            Filter Crew
          </h2>

          {/* Discipline */}
          <FilterGroup label="Role / Discipline">
            <select value={discipline} onChange={e => { setDiscipline(e.target.value); search({ discipline: e.target.value }) }}
              className="input-base appearance-none pr-8 bg-card">
              <option value="">All roles</option>
              {DISCIPLINES.map(({ group, roles }) => (
                <optgroup key={group} label={`— ${group}`}>
                  {roles.map(r => <option key={r}>{r}</option>)}
                </optgroup>
              ))}
            </select>
          </FilterGroup>

          <hr className="border-border my-5" />

          {/* Experience */}
          <FilterGroup label="Years of Experience">
            <input type="range" min={0} max={20} value={maxExp}
              onChange={e => { setMaxExp(+e.target.value); search({ maxExp: +e.target.value }) }} />
            <div className="flex justify-between text-xs text-text-muted mt-1">
              <span>0 yrs</span>
              <span className="text-text-base font-medium">{maxExp >= 20 ? 'Any' : `${maxExp} yrs`}</span>
              <span>20+ yrs</span>
            </div>
          </FilterGroup>

          <hr className="border-border my-5" />

          {/* Region */}
          <FilterGroup label="Region">
            <CheckList items={REGIONS} checked={regions}
              onChange={v => { const n = toggleArr(regions,v); setRegions(n); search({ regions: n }) }} />
          </FilterGroup>

          <hr className="border-border my-5" />

          {/* Production type */}
          <FilterGroup label="Production Type">
            <CheckList items={PROD_TYPES} checked={prodTypes} cols={1}
              onChange={v => { const n = toggleArr(prodTypes,v); setProdTypes(n); search({ prodTypes: n }) }} />
          </FilterGroup>

          <hr className="border-border my-5" />

          {/* Equipment */}
          <FilterGroup label="Equipment / Software">
            <CheckList items={EQUIPMENT} checked={equipment}
              onChange={v => { const n = toggleArr(equipment,v); setEquipment(n); search({ equipment: n }) }} />
          </FilterGroup>

          <button onClick={reset}
            className="w-full mt-4 py-2 text-text-muted text-[11px] font-medium uppercase tracking-widest border border-border rounded-md hover:border-text-muted hover:text-text-base transition-all">
            ↺ Reset Filters
          </button>
        </aside>

        {/* ── RESULTS ── */}
        <main className="p-8">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-syne font-bold text-lg text-white">
              Showing <span className="text-accent">{crew.length}</span> crew members
              {loading && <span className="text-text-muted text-sm font-normal ml-2">Searching…</span>}
            </h2>
          </div>

          {fetchError ? (
            <div className="text-center py-20 text-text-muted">
              <p className="text-4xl mb-4 opacity-30">⚠</p>
              <h3 className="font-syne text-lg text-text-base mb-1">Something went wrong</h3>
              <p>{fetchError}</p>
            </div>
          ) : crew.length === 0 ? (
            <div className="text-center py-20 text-text-muted">
              <p className="text-4xl mb-4 opacity-30">🎬</p>
              <h3 className="font-syne text-lg text-text-base mb-1">No crew found</h3>
              <p>Try adjusting your filters.</p>
            </div>
          ) : (
            <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(268px,1fr))' }}>
              {crew.map(c => (
                <CrewCard
                  key={c.id}
                  crew={c}
                  shortlisted={shortlist.includes(c.id)}
                  onToggleShortlist={() => toggleShortlist(c.id)}
                  onViewDetail={() => setDetailCrew(c)}
                  onPropose={() => setProposalTarget(c)}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      {detailCrew && (
        <CrewDetailModal
          crew={detailCrew}
          shortlisted={shortlist.includes(detailCrew.id)}
          onClose={() => setDetailCrew(null)}
          onShortlist={() => toggleShortlist(detailCrew.id)}
          onPropose={() => { setDetailCrew(null); setProposalTarget(detailCrew) }}
        />
      )}
      {proposalTarget && (
        <ProposalModal
          crew={proposalTarget}
          onClose={() => setProposalTarget(null)}
        />
      )}
    </>
  )
}

// ── Small helpers ──
function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-0">
      <span className="block text-[10px] text-text-dim uppercase tracking-[0.15em] font-medium mb-2">{label}</span>
      {children}
    </div>
  )
}

function CheckList({ items, checked, onChange, cols = 2 }: {
  items: string[]; checked: string[]; onChange: (v: string) => void; cols?: number
}) {
  return (
    <div className={`grid gap-0.5`} style={{ gridTemplateColumns: `repeat(${cols},1fr)` }}>
      {items.map(item => (
        <label key={item} className="flex items-center gap-2 text-[12px] text-text-muted hover:text-text-base cursor-pointer px-1.5 py-1 rounded hover:bg-card transition-colors">
          <input type="checkbox" checked={checked.includes(item)} onChange={() => onChange(item)} className="w-3.5 h-3.5" />
          {item}
        </label>
      ))}
    </div>
  )
}
