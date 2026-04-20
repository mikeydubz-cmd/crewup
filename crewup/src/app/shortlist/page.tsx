// src/app/shortlist/page.tsx
import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase'
import NavBar from '@/components/layout/NavBar'
import ShortlistView from '@/components/ui/ShortlistView'

export default async function ShortlistPage() {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login?next=/shortlist')

  const { data: shortlist } = await supabase
    .from('shortlists')
    .select(`
      id, created_at,
      crew:crew_id (
        id, discipline, department, region, experience_years,
        union_guild, bio, available, equipment, prod_types,
        full_name, avatar_url
      )
    `)
    .eq('hirer_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <>
      <NavBar user={user} />
      <main className="px-11 py-8">
        <div className="mb-7 pb-5 border-b border-border">
          <h1 className="font-syne font-extrabold text-3xl text-white tracking-tight">Your Shortlist</h1>
          <p className="text-text-muted text-sm mt-1">
            Review your selected crew and send booking proposals.
          </p>
        </div>
        <ShortlistView shortlist={shortlist ?? []} userId={user.id} />
      </main>
    </>
  )
}
