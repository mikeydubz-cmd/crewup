// src/components/ui/CrewProfileForm.tsx
'use client'
import { useState } from 'react'
import { createBrowserClient } from '@/lib/supabase'

const DISCIPLINES = [
  { group: 'Direction & Production', roles: ['Director','Producer','Executive Producer','Line Producer','Production Manager','Production Coordinator','Runner'] },
  { group: 'Camera & Lighting',      roles: ['Director of Photography','Camera Operator','1st AC / Focus Puller','Gaffer','Spark / Electrician','Grip'] },
  { group: 'Sound',                  roles: ['Production Sound Mixer','Boom Operator','Sound Designer','Dubbing Mixer'] },
  { group: 'Editing & Post',         roles: ['Film Editor','Colourist','VFX Artist','Motion Graphics Designer','Compositor'] },
  { group: 'Podcast & Radio',        roles: ['Podcast Producer','Radio Producer','Audio Engineer'] },
  { group: 'Other',                  roles: ['Scriptwriter','Researcher','Production Designer','Casting Director'] },
]

const DEPT_MAP: Record<string, string> = {
  'Director':'Direction & Production','Producer':'Direction & Production','Executive Producer':'Direction & Production',
  'Line Producer':'Direction & Production','Production Manager':'Direction & Production',
  'Production Coordinator':'Direction & Production','Runner':'Direction & Production',
  'Director of Photography':'Camera & Lighting','Camera Operator':'Camera & Lighting',
  '1st AC / Focus Puller':'Camera & Lighting','Gaffer':'Camera & Lighting',
  'Spark / Electrician':'Camera & Lighting','Grip':'Camera & Lighting',
  'Production Sound Mixer':'Sound','Boom Operator':'Sound','Sound Designer':'Sound','Dubbing Mixer':'Sound',
  'Film Editor':'Editing & Post','Colourist':'Editing & Post','VFX Artist':'Editing & Post',
  'Motion Graphics Designer':'Editing & Post','Compositor':'Editing & Post',
  'Podcast Producer':'Podcast & Radio','Radio Producer':'Podcast & Radio','Audio Engineer':'Podcast & Radio',
  'Scriptwriter':'Other','Researcher':'Other','Production Designer':'Other','Casting Director':'Other',
}

const REGIONS    = ['London','South East','Midlands','North England','Scotland','Wales','Remote / Travel','International']
const EQUIPMENT  = ['ARRI','RED','Sony FX','Avid','Premiere Pro','DaVinci Resolve','After Effects','Pro Tools','Nuke','Cinema 4D']
const PROD_TYPES = ['TV Drama','Documentary','Film','Advertising','Podcast','Radio','Live Events','Corporate','Music Video']
const UNIONS     = ['BECTU Member','PACT Crew','Equity','NUJ','Non-union']

interface Props { existing: any; userId: string }

export default function CrewProfileForm({ existing, userId }: Props) {
  const supabase = createBrowserClient()

  const [discipline,  setDiscipline]  = useState(existing?.discipline  ?? '')
  const [region,      setRegion]      = useState(existing?.region      ?? '')
  const [exp,         setExp]         = useState(existing?.experience_years?.toString() ?? '')
  const [rate,        setRate]        = useState(existing?.day_rate?.toString() ?? '')
  const [union,       setUnion]       = useState(existing?.union_guild  ?? '')
  const [bio,         setBio]         = useState(existing?.bio          ?? '')
  const [portfolio,   setPortfolio]   = useState(existing?.portfolio_url ?? '')
  const [equipment,   setEquipment]   = useState<string[]>(existing?.equipment  ?? [])
  const [prodTypes,   setProdTypes]   = useState<string[]>(existing?.prod_types  ?? [])
  const [available,   setAvailable]   = useState(existing?.available    ?? true)
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState('')
  const [success,     setSuccess]     = useState(false)

  const toggle = (arr: string[], val: string, set: (v: string[]) => void) =>
    set(arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!discipline || !region || !exp || !rate) { setError('Please fill in all required fields.'); return }
    const expNum = parseInt(exp, 10)
    const rateNum = parseInt(rate, 10)
    if (Number.isNaN(expNum) || Number.isNaN(rateNum)) {
      setError('Experience and rate must be valid numbers.'); return
    }
    setLoading(true); setError('')

    const payload = {
      user_id: userId,
      discipline,
      department: DEPT_MAP[discipline] ?? 'Other',
      region,
      experience_years: expNum,
      day_rate: rateNum,
      union_guild: union || null,
      bio: bio || null,
      portfolio_url: portfolio || null,
      equipment,
      prod_types: prodTypes,
      available,
    }

    const { error: dbError } = existing
      ? await supabase.from('crew_profiles').update(payload).eq('user_id', userId)
      : await supabase.from('crew_profiles').insert(payload)

    setLoading(false)
    if (dbError) { setError(dbError.message); return }
    setSuccess(true)
  }

  if (success) return (
    <div className="text-center py-16 max-w-md">
      <div className="text-5xl mb-5">🎬</div>
      <h2 className="font-syne font-extrabold text-2xl text-white mb-3">
        {existing ? 'Profile updated.' : 'Welcome to CrewUp.'}
      </h2>
      <p className="text-text-muted">
        Your profile is live. Production companies and broadcasters will find you when your skills match their needs.
      </p>
    </div>
  )

  return (
    <form onSubmit={save} className="bg-card border border-border rounded-xl p-8 max-w-[700px] space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Role / Discipline *">
          <select className="input-base appearance-none bg-surface pr-8" value={discipline} onChange={e => setDiscipline(e.target.value)} required>
            <option value="">Select your role</option>
            {DISCIPLINES.map(({ group, roles }) => (
              <optgroup key={group} label={`— ${group}`}>
                {roles.map(r => <option key={r}>{r}</option>)}
              </optgroup>
            ))}
          </select>
        </Field>
        <Field label="Base Region *">
          <select className="input-base appearance-none bg-surface pr-8" value={region} onChange={e => setRegion(e.target.value)} required>
            <option value="">Select region</option>
            {REGIONS.map(r => <option key={r}>{r}</option>)}
          </select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Years in Industry *">
          <input className="input-base" type="number" min={0} placeholder="e.g. 7" value={exp} onChange={e => setExp(e.target.value)} required />
        </Field>
        <Field label="Day Rate (£) — private *">
          <input className="input-base" type="number" min={0} placeholder="e.g. 550" value={rate} onChange={e => setRate(e.target.value)} required />
          <p className="text-[11px] text-text-dim mt-1.5">🔒 Never shown publicly — used only for matching.</p>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Union / Guild">
          <select className="input-base appearance-none bg-surface pr-8" value={union} onChange={e => setUnion(e.target.value)}>
            <option value="">Not applicable</option>
            {UNIONS.map(u => <option key={u}>{u}</option>)}
          </select>
        </Field>
        <Field label="Currently Available">
          <div className="flex gap-2 mt-1">
            {[true, false].map(v => (
              <button key={String(v)} type="button" onClick={() => setAvailable(v)}
                className={`flex-1 py-2 text-sm rounded-md border transition-all ${
                  available === v
                    ? v ? 'bg-green/10 border-green text-green' : 'bg-red/10 border-red text-red'
                    : 'border-border text-text-muted hover:border-border-light'
                }`}>
                {v ? '● Available' : '● Busy'}
              </button>
            ))}
          </div>
        </Field>
      </div>

      <Field label="Bio / Credits">
        <textarea className="input-base min-h-[110px] resize-y"
          placeholder="Summarise your experience, notable productions, broadcasters worked with…"
          value={bio} onChange={e => setBio(e.target.value)} />
      </Field>

      <Field label="IMDb / Portfolio / Showreel URL">
        <input className="input-base" type="url" placeholder="https://imdb.com/name/nmxxxxxxx"
          value={portfolio} onChange={e => setPortfolio(e.target.value)} />
      </Field>

      <Field label="Equipment & Software">
        <div className="grid grid-cols-2 gap-1">
          {EQUIPMENT.map(item => (
            <CheckItem key={item} label={item} checked={equipment.includes(item)}
              onChange={() => toggle(equipment, item, setEquipment)} />
          ))}
        </div>
      </Field>

      <Field label="Production Type Experience">
        <div className="grid grid-cols-3 gap-1">
          {PROD_TYPES.map(item => (
            <CheckItem key={item} label={item} checked={prodTypes.includes(item)}
              onChange={() => toggle(prodTypes, item, setProdTypes)} />
          ))}
        </div>
      </Field>

      {error && <p className="text-red text-sm bg-red/10 border border-red/20 rounded-md px-3 py-2">{error}</p>}

      <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-[14px]">
        {loading ? 'Saving…' : existing ? 'Save Changes' : 'Create Crew Profile →'}
      </button>
    </form>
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

function CheckItem({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex items-center gap-2 text-[12px] text-text-muted hover:text-text-base cursor-pointer px-2 py-1.5 rounded hover:bg-surface transition-colors">
      <input type="checkbox" checked={checked} onChange={onChange} className="w-3.5 h-3.5" />
      {label}
    </label>
  )
}
