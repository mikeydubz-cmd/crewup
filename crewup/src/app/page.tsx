// src/app/page.tsx
// Server Component — fetches initial crew list, renders search UI

import { createServerClient } from '@/lib/supabase'
import NavBar from '@/components/layout/NavBar'
import CrewSearch from '@/components/ui/CrewSearch'

export default async function HomePage() {
  const supabase = createServerClient()

  // Initial load — all crew, no filters
  const { data: crew } = await supabase
    .from('crew_public')
    .select('*')
    .order('experience_years', { ascending: false })

  const { data: { user } } = await supabase.auth.getUser()

  return (
    <>
      <NavBar user={user} />
      <main>
        {/* Hero */}
        <section className="bg-surface border-b border-border px-12 py-14 relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_50%,rgba(232,160,32,0.06),transparent_65%)]" />
          <div className="relative">
            <p className="text-accent text-xs font-medium tracking-[0.2em] uppercase mb-4 flex items-center gap-2">
              <span className="w-6 h-px bg-accent inline-block" />
              Production Talent Platform
            </p>
            <h1 className="font-syne font-extrabold text-5xl text-white leading-[1.1] tracking-tight max-w-2xl">
              The <em className="not-italic text-accent">crew</em> you need,<br />ready to roll.
            </h1>
            <p className="text-text-muted mt-4 max-w-lg text-[15px] leading-relaxed">
              Connect with experienced production talent across TV, film, radio, podcast,
              advertising, post-production and beyond.
            </p>
            <div className="flex gap-9 mt-8">
              {[['600+', 'Crew Members'], ['40+', 'Disciplines'], ['UK & Intl', 'Coverage']].map(([n, l]) => (
                <div key={l}>
                  <div className="font-syne font-bold text-xl text-white">{n}</div>
                  <div className="text-text-muted text-[11px] uppercase tracking-widest mt-0.5">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Search + filters + cards */}
        <CrewSearch initialCrew={crew ?? []} userId={user?.id} />
      </main>
    </>
  )
}
