// src/lib/email.ts
// ─────────────────────────────────────────────────────────────
// Transactional emails via Resend
// Docs: https://resend.com/docs
// ─────────────────────────────────────────────────────────────

import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM   = process.env.EMAIL_FROM ?? 'noreply@crewup.co.uk'
const APP    = process.env.NEXT_PUBLIC_APP_URL ?? 'https://crewup.co.uk'

// ── New booking proposal → crew member ───────────────────────
export async function sendProposalNotification({
  toEmail,
  toName,
  hirerName,
  projectType,
  bookingId,
}: {
  toEmail:     string
  toName:      string
  hirerName:   string
  projectType: string
  bookingId:   string
}) {
  return resend.emails.send({
    from:    FROM,
    to:      toEmail,
    subject: `New booking proposal: ${projectType} from ${hirerName}`,
    html: `
      <p>Hi ${toName},</p>
      <p><strong>${hirerName}</strong> has sent you a booking proposal for a
         <strong>${projectType}</strong> project via CrewUp.</p>
      <p>
        <a href="${APP}/bookings/${bookingId}" style="
          display:inline-block;padding:10px 20px;background:#e8a020;
          color:#0a0a0f;border-radius:5px;text-decoration:none;font-weight:600;">
          View &amp; Respond →
        </a>
      </p>
      <p style="color:#888;font-size:12px;">CrewUp — Production Talent Platform</p>
    `,
  })
}

// ── Booking accepted → hirer ─────────────────────────────────
export async function sendAcceptanceNotification({
  toEmail,
  toName,
  crewName,
  projectType,
  agreedRate,
  bookingId,
}: {
  toEmail:     string
  toName:      string
  crewName:    string
  projectType: string
  agreedRate:  number
  bookingId:   string
}) {
  return resend.emails.send({
    from:    FROM,
    to:      toEmail,
    subject: `${crewName} accepted your booking proposal`,
    html: `
      <p>Hi ${toName},</p>
      <p>Great news — <strong>${crewName}</strong> has accepted your proposal for
         <strong>${projectType}</strong>.</p>
      <p>Agreed day rate: <strong>£${agreedRate.toLocaleString()}</strong></p>
      <p>
        <a href="${APP}/bookings/${bookingId}" style="
          display:inline-block;padding:10px 20px;background:#22c97a;
          color:#0a0a0f;border-radius:5px;text-decoration:none;font-weight:600;">
          View Booking →
        </a>
      </p>
      <p style="color:#888;font-size:12px;">CrewUp — Production Talent Platform</p>
    `,
  })
}

// ── Booking declined → hirer ─────────────────────────────────
export async function sendDeclineNotification({
  toEmail,
  toName,
  crewName,
  projectType,
  bookingId,
}: {
  toEmail:     string
  toName:      string
  crewName:    string
  projectType: string
  bookingId:   string
}) {
  return resend.emails.send({
    from: FROM,
    to:   toEmail,
    subject: `${crewName} is unavailable for your project`,
    html: `
      <p>Hi ${toName},</p>
      <p><strong>${crewName}</strong> is unable to take on your
         <strong>${projectType}</strong> project at this time.</p>
      <p>
        <a href="${APP}/crew" style="
          display:inline-block;padding:10px 20px;background:#e8a020;
          color:#0a0a0f;border-radius:5px;text-decoration:none;font-weight:600;">
          Find Other Crew →
        </a>
      </p>
      <p style="color:#888;font-size:12px;">CrewUp — Production Talent Platform</p>
    `,
  })
}

// ── New clarification message ─────────────────────────────────
export async function sendMessageNotification({
  toEmail,
  toName,
  fromName,
  bookingId,
  preview,
}: {
  toEmail:   string
  toName:    string
  fromName:  string
  bookingId: string
  preview:   string
}) {
  return resend.emails.send({
    from:    FROM,
    to:      toEmail,
    subject: `New message from ${fromName}`,
    html: `
      <p>Hi ${toName},</p>
      <p><strong>${fromName}</strong> sent you a message about a booking:</p>
      <blockquote style="border-left:3px solid #e8a020;padding:8px 16px;color:#666;">
        "${preview.slice(0, 200)}${preview.length > 200 ? '…' : ''}"
      </blockquote>
      <p>
        <a href="${APP}/bookings/${bookingId}" style="
          display:inline-block;padding:10px 20px;background:#e8a020;
          color:#0a0a0f;border-radius:5px;text-decoration:none;font-weight:600;">
          Reply →
        </a>
      </p>
      <p style="color:#888;font-size:12px;">CrewUp — Production Talent Platform</p>
    `,
  })
}
