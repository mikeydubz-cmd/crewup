// src/app/profile/page.tsx
import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase'
import NavBar from '@/components/layout/NavBar'
import CrewProfileForm from '@/components/ui/CrewProfileForm'

export default async function ProfilePage() {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login?next=/profile')

  // Check if they already have a crew profile
  const { data: existing } = await supabase
    .from('crew_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  return (
    <>
      <NavBar user={user} />
      <main className="px-11 py-8">
        <div className="mb-7 pb-5 border-b border-border">
          <h1 className="font-syne font-extrabold text-3xl text-white tracking-tight">
            {existing ? 'Edit Your Profile' : 'Join as Crew'}
          </h1>
          <p className="text-text-muted text-sm mt-1">
            Get discovered by production companies and broadcasters.
            Your day rate stays private — used only for matching.
          </p>
        </div>
        <CrewProfileForm existing={existing} userId={user.id} />
      </main>
    </>
  )
}
