// src/app/bookings/page.tsx
import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase'
import NavBar from '@/components/layout/NavBar'
import BookingsView from '@/components/ui/BookingsView'

export default async function BookingsPage() {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login?next=/bookings')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name, company_name')
    .eq('id', user.id)
    .single()

  // Fetch bookings — RLS returns only what this user is party to
  const { data: bookings } = await supabase
    .from('bookings')
    .select(`
      id, project_type, duration, start_date, location, brief,
      agreed_rate, status, created_at, updated_at,
      crew_profiles:crew_id (
        id, discipline, region, experience_years, available,
        profiles:user_id ( full_name, avatar_url, email )
      ),
      hirer:hirer_id ( full_name, company_name, email ),
      messages (
        id, sender_id, body, created_at,
        sender:sender_id ( full_name )
      )
    `)
    .order('created_at', { ascending: false })

  return (
    <>
      <NavBar user={user} />
      <main className="px-11 py-8">
        <div className="mb-7 pb-5 border-b border-border">
          <h1 className="font-syne font-extrabold text-3xl text-white tracking-tight">Bookings</h1>
          <p className="text-text-muted text-sm mt-1">Manage outgoing proposals and incoming booking requests.</p>
        </div>
        <BookingsView
          bookings={bookings ?? []}
          userRole={profile?.role ?? 'hirer'}
          userId={user.id}
        />
      </main>
    </>
  )
}
