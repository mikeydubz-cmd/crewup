// src/components/ui/BookingsView.tsx
'use client'
import { useState } from 'react'
import type { Booking, BookingStatus } from '@/types'

interface Props {
  bookings: Booking[]
  userRole: string
  userId: string
}

export default function BookingsView({ bookings: initial, userRole, userId }: Props) {
  const [bookings, setBookings] = useState<Booking[]>(initial)
  const [activeTab, setActiveTab] = useState<'sent' | 'received'>('sent')
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({})

  async function updateStatus(bookingId: string, status: BookingStatus) {
    const res = await fetch(`/api/bookings/${bookingId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    if (res.ok) {
      const { booking } = await res.json()
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, ...booking } : b))
    }
  }

  async function sendMessage(bookingId: string) {
    const body = replyInputs[bookingId]?.trim()
    if (!body) return
    const res = await fetch(`/api/bookings/${bookingId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body }),
    })
    if (res.ok) {
      const { message } = await res.json()
      setBookings(prev => prev.map(b =>
        b.id === bookingId
          ? { ...b, messages: [...(b.messages ?? []), message] }
          : b
      ))
      setReplyInputs(prev => ({ ...prev, [bookingId]: '' }))
    }
  }

  const STATUS_LABEL: Record<BookingStatus, string> = {
    pending: userRole === 'hirer' ? 'Awaiting Response' : 'New Request',
    accepted: 'Accepted',
    declined: 'Declined',
    clarifying: userRole === 'hirer' ? 'Clarification Requested' : 'Awaiting Reply',
  }
  const STATUS_CLS: Record<BookingStatus, string> = {
    pending: 'status-pending',
    accepted: 'status-accepted',
    declined: 'status-declined',
    clarifying: 'status-clarifying',
  }

  function BookingCard({ b }: { b: Booking }) {
    const crewMeta = (b as any).crew_profiles
    const hirerMeta = (b as any).hirer ?? (b as any).profiles
    const crewName = crewMeta?.profiles?.full_name ?? crewMeta?.full_name ?? '—'
    const hirerName = hirerMeta?.company_name ?? hirerMeta?.full_name ?? '—'
    const isHirer = userRole === 'hirer'

    return (
      <div className="bg-card border border-border rounded-xl p-6 mb-3 hover:border-border-light transition-colors">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h3 className="font-syne font-bold text-[16px] text-white mb-1">
              {b.project_type}
              {' — '}
              <em className="not-italic text-text-muted font-normal">{isHirer ? crewName : hirerName}</em>
            </h3>
            <p className="text-[12px] text-text-muted mb-3">
              {isHirer ? `Sent to ${crewMeta?.discipline ?? ''}` : `From ${hirerName}`}
              {' · '}{b.duration}
              {b.start_date && ` · Starts ${b.start_date}`}
            </p>

            {/* Chips */}
            <div className="flex flex-wrap gap-2 mb-3">
              {b.location && <Chip>📍 {b.location}</Chip>}
              {!isHirer && b.status === 'accepted' && b.agreed_rate && (
                <div className="w-full bg-green/10 border border-green/20 rounded-lg px-4 py-3 text-green text-[13px] mb-1">
                  ✦ {isHirer ? 'Agreed' : 'Your confirmed'} day rate:{' '}
                  <strong className="font-syne text-lg">£{b.agreed_rate.toLocaleString()}</strong>
                </div>
              )}
              {isHirer && b.status === 'accepted' && b.agreed_rate && (
                <div className="w-full bg-green/10 border border-green/20 rounded-lg px-4 py-3 text-green text-[13px] mb-1">
                  ✦ Agreed day rate:{' '}
                  <strong className="font-syne text-lg">£{b.agreed_rate.toLocaleString()}</strong>
                  {' '}— set at the optimal rate within your budget.
                </div>
              )}
            </div>

            {/* Brief */}
            <div className="bg-white/3 border border-border rounded-lg px-4 py-3 text-[13px] text-text-muted leading-relaxed mb-3">
              {b.brief}
            </div>

            {/* Message thread */}
            {(b.messages ?? []).length > 0 && (
              <div className="border-t border-border pt-3 mt-3 space-y-2">
                {(b.messages ?? []).map(m => (
                  <div key={m.id} className="bg-white/4 rounded-lg px-3 py-2.5 text-[12px] text-text-muted">
                    <div className="text-[10px] text-accent font-semibold uppercase tracking-wider mb-1">
                      {(m as any).sender?.full_name ?? 'Unknown'}
                    </div>
                    {m.body}
                  </div>
                ))}
              </div>
            )}

            {/* Reply input */}
            {(b.status === 'pending' || b.status === 'clarifying') && (
              <div className="flex gap-2 mt-3">
                <input
                  className="input-base flex-1 text-[12px] py-2"
                  placeholder="Send a message…"
                  value={replyInputs[b.id] ?? ''}
                  onChange={e => setReplyInputs(prev => ({ ...prev, [b.id]: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && sendMessage(b.id)}
                />
                <button onClick={() => sendMessage(b.id)} className="btn-primary px-3 py-2 text-xs">Send</button>
              </div>
            )}
          </div>

          {/* Status + actions */}
          <div className="flex flex-col gap-2 items-end shrink-0">
            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider ${STATUS_CLS[b.status]}`}>
              {STATUS_LABEL[b.status]}
            </span>
            {!isHirer && (b.status === 'pending' || b.status === 'clarifying') && (
              <>
                <button onClick={() => updateStatus(b.id, 'accepted')} className="btn-green text-xs px-3 py-1.5">Accept</button>
                <button onClick={() => updateStatus(b.id, 'declined')} className="btn-danger text-xs px-3 py-1.5">Decline</button>
              </>
            )}
            {isHirer && b.status === 'pending' && (
              <button
                onClick={async () => {
                  if (!confirm('Cancel this proposal?')) return
                  const res = await fetch(`/api/bookings/${b.id}`, { method: 'DELETE' })
                  if (res.ok) {
                    setBookings(prev => prev.filter(x => x.id !== b.id))
                  }
                }}
                className="btn-danger text-xs px-3 py-1.5"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  const empty = (
    <div className="text-center py-16 text-text-muted">
      <div className="text-4xl mb-4 opacity-30">📋</div>
      <h3 className="font-syne text-lg text-text-base mb-1">
        {activeTab === 'sent' ? 'No proposals sent yet' : 'No requests yet'}
      </h3>
      <p className="text-sm">
        {activeTab === 'sent'
          ? 'Shortlist crew and send a booking proposal to get started.'
          : 'Booking requests from production companies will appear here.'}
      </p>
    </div>
  )

  return (
    <>
      {/* Tabs */}
      <div className="flex gap-0 border-b border-border mb-6">
        {(['sent', 'received'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-2.5 text-[12px] font-medium uppercase tracking-widest border-b-2 -mb-px transition-all ${
              activeTab === tab ? 'border-accent text-accent' : 'border-transparent text-text-muted hover:text-text-base'
            }`}
          >
            {tab === 'sent' ? 'Sent Proposals' : 'Crew Inbox'}
          </button>
        ))}
      </div>

      {bookings.length === 0 ? empty : bookings.map(b => <BookingCard key={b.id} b={b} />)}
    </>
  )
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="bg-white/5 border border-border text-text-muted text-[11px] px-2.5 py-1 rounded-md">{children}</span>
  )
}
