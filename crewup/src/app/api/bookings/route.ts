// src/app/api/bookings/route.ts
// POST /api/bookings  — create a new booking proposal
// GET  /api/bookings  — list bookings for the current user

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { resolveAgreedRate } from '@/lib/rateEngine'
import { sendProposalNotification } from '@/lib/email'
import type { CreateBookingRequest } from '@/types'

// ── POST: hirer sends a proposal ─────────────────────────────
export async function POST(req: NextRequest) {
  const supabase = createServerClient()

  // Auth check
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })
  }

  const body: CreateBookingRequest = await req.json()
  const { crew_id, project_type, duration, start_date, location, brief, budget_min, budget_max } = body

  // Validate
  if (!crew_id || !project_type || !brief || !budget_min || !budget_max) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }
  if (budget_min > budget_max) {
    return NextResponse.json({ error: 'budget_min must be ≤ budget_max' }, { status: 400 })
  }

  // ── Rate matching (server-side only) ─────────────────────
  // crew day_rate is read with service role and NEVER returned to client
  const agreed_rate = await resolveAgreedRate(crew_id, budget_min, budget_max)

  // Insert booking
  const { data: booking, error } = await supabase
    .from('bookings')
    .insert({
      hirer_id:    user.id,
      crew_id,
      project_type,
      duration,
      start_date,
      location,
      brief,
      budget_min,
      budget_max,
      agreed_rate,
      status: 'pending',
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  // ── Fire email notification to crew ──────────────────────
  try {
    // Get crew email
    const { data: crewProfile } = await supabase
      .from('crew_public')
      .select('user_id, full_name')
      .eq('id', crew_id)
      .single()

    const { data: crewUser } = await supabase
      .from('profiles')
      .select('email, full_name')
      .eq('id', crewProfile?.user_id)
      .single()

    const { data: hirer } = await supabase
      .from('profiles')
      .select('full_name, company_name')
      .eq('id', user.id)
      .single()

    if (crewUser) {
      await sendProposalNotification({
        toEmail:     crewUser.email,
        toName:      crewUser.full_name ?? 'there',
        hirerName:   hirer?.company_name ?? hirer?.full_name ?? 'A production company',
        projectType: project_type,
        bookingId:   booking.id,
      })
    }
  } catch (emailErr) {
    // Don't fail the request if email fails — log and continue
    console.error('Email send failed:', emailErr)
  }

  // Return booking WITHOUT budget fields exposed unnecessarily
  const { budget_min: _min, budget_max: _max, ...safeBooking } = booking
  return NextResponse.json({ booking: safeBooking }, { status: 201 })
}

// ── GET: list bookings for current user ──────────────────────
export async function GET(_req: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  let query = supabase
    .from('bookings')
    .select(`
      id, project_type, duration, start_date, location, brief,
      agreed_rate, status, created_at, updated_at,
      crew_profiles:crew_id ( id, discipline, region, experience_years, available,
        profiles:user_id ( full_name, avatar_url, email )
      ),
      profiles:hirer_id ( full_name, company_name, email ),
      messages ( id, sender_id, body, created_at,
        profiles:sender_id ( full_name )
      )
    `)
    .order('created_at', { ascending: false })

  // Hirers see bookings they sent; crew see bookings sent to them
  // RLS handles this automatically — no extra filter needed

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Strip budget fields from the response entirely
  const sanitised = (data ?? []).map(b => {
    const { ...rest } = b as any
    delete rest.budget_min
    delete rest.budget_max
    return rest
  })

  return NextResponse.json({ bookings: sanitised, userRole: profile?.role })
}
