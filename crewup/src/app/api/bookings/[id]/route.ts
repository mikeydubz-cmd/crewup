// src/app/api/bookings/[id]/route.ts
// PATCH  /api/bookings/:id  — crew updates booking status
// POST   /api/bookings/:id  — either party sends a message
// DELETE /api/bookings/:id  — hirer cancels a pending proposal

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, createServiceClient } from '@/lib/supabase'
import { sendAcceptanceNotification, sendDeclineNotification, sendMessageNotification } from '@/lib/email'
import type { BookingStatus } from '@/types'

// ── PATCH: update status (crew only) ─────────────────────────
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

  const { status }: { status: BookingStatus } = await req.json()
  const validStatuses: BookingStatus[] = ['accepted', 'declined', 'clarifying']
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
  }

  // RLS ensures only the crew member on this booking can update it
  const { data: booking, error } = await supabase
    .from('bookings')
    .update({ status })
    .eq('id', params.id)
    .select(`
      id, project_type, agreed_rate, status,
      crew_profiles:crew_id ( user_id,
        profiles:user_id ( full_name, email )
      ),
      profiles:hirer_id ( full_name, company_name, email )
    `)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // ── Fire email based on new status ───────────────────────
  try {
    const hirer = (booking as any).profiles
    const crewMeta = (booking as any).crew_profiles?.profiles

    if (status === 'accepted' && hirer && booking.agreed_rate) {
      await sendAcceptanceNotification({
        toEmail:     hirer.email,
        toName:      hirer.company_name ?? hirer.full_name ?? 'there',
        crewName:    crewMeta?.full_name ?? 'The crew member',
        projectType: booking.project_type,
        agreedRate:  booking.agreed_rate,
        bookingId:   booking.id,
      })
    }

    if (status === 'declined' && hirer) {
      await sendDeclineNotification({
        toEmail:     hirer.email,
        toName:      hirer.company_name ?? hirer.full_name ?? 'there',
        crewName:    crewMeta?.full_name ?? 'The crew member',
        projectType: booking.project_type,
        bookingId:   booking.id,
      })
    }
  } catch (e) {
    console.error('Email notification failed:', e)
  }

  return NextResponse.json({ booking })
}

// ── POST: send a message on a booking ────────────────────────
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

  const { body }: { body: string } = await req.json()
  if (!body?.trim()) return NextResponse.json({ error: 'Message body required' }, { status: 400 })

  const { data: message, error } = await supabase
    .from('messages')
    .insert({ booking_id: params.id, sender_id: user.id, body: body.trim() })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Notify the other party
  try {
    const { data: booking } = await supabase
      .from('bookings')
      .select(`
        project_type, hirer_id,
        crew_profiles:crew_id ( user_id,
          profiles:user_id ( full_name, email )
        ),
        profiles:hirer_id ( full_name, company_name, email )
      `)
      .eq('id', params.id)
      .single()

    if (booking) {
      const hirer = (booking as any).profiles
      const crewMeta = (booking as any).crew_profiles?.profiles
      const senderIsHirer = user.id === booking.hirer_id

      const recipient = senderIsHirer ? crewMeta : hirer
      const senderName = senderIsHirer
        ? (hirer?.company_name ?? hirer?.full_name ?? 'The production company')
        : (crewMeta?.full_name ?? 'The crew member')

      if (recipient?.email) {
        await sendMessageNotification({
          toEmail:   recipient.email,
          toName:    recipient.full_name ?? 'there',
          fromName:  senderName,
          bookingId: params.id,
          preview:   body,
        })
      }
    }
  } catch (e) {
    console.error('Message notification failed:', e)
  }

  return NextResponse.json({ message }, { status: 201 })
}

// ── DELETE: hirer cancels a pending proposal ──────────────────
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

  // Verify ownership and that booking is still pending
  const { data: booking } = await supabase
    .from('bookings')
    .select('hirer_id, status')
    .eq('id', params.id)
    .single()

  if (!booking) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (booking.hirer_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  if (booking.status !== 'pending') {
    return NextResponse.json({ error: 'Only pending proposals can be cancelled' }, { status: 409 })
  }

  // Use service client to bypass the missing RLS DELETE policy for hirers
  const service = createServiceClient()
  const { error } = await service.from('bookings').delete().eq('id', params.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
