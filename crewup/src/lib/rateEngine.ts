// src/lib/rateEngine.ts
// ─────────────────────────────────────────────────────────────
// Rate matching logic — runs SERVER-SIDE ONLY
// The crew member's day_rate is NEVER sent to the client.
// This module is imported only by API Route Handlers.
// ─────────────────────────────────────────────────────────────

import { createServiceClient } from '@/lib/supabase'

/**
 * Given a crew member's private day rate and a hirer's budget range,
 * return the highest fair agreed rate:
 *
 * - If crew rate is within budget:  agree at the crew's own rate
 *   (they earn their full ask; hirer saves vs their max)
 * - If crew rate is below budget min:  agree at crew's rate
 *   (no reason to overpay beyond what crew asked)
 * - If crew rate is above budget max:  offer the budget max as a
 *   counter — crew can accept or decline
 */
export function calculateAgreedRate(
  crewRate: number,
  budgetMin: number,
  budgetMax: number
): number {
  if (crewRate >= budgetMin && crewRate <= budgetMax) {
    // Perfect match — crew earns their full rate
    return crewRate
  }
  if (crewRate < budgetMin) {
    // Crew is cheaper than the floor — pay their actual rate
    return crewRate
  }
  // Crew is above budget ceiling — offer the max as a counter-offer
  return budgetMax
}

/**
 * Fetch crew rate from DB (service role bypasses RLS) and compute
 * the agreed rate. Called in the POST /api/bookings route handler.
 */
export async function resolveAgreedRate(
  crewProfileId: string,
  budgetMin: number,
  budgetMax: number
): Promise<number> {
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from('crew_profiles')
    .select('day_rate')
    .eq('id', crewProfileId)
    .single()

  if (error || !data) {
    throw new Error(`Could not fetch crew rate: ${error?.message}`)
  }

  return calculateAgreedRate(data.day_rate, budgetMin, budgetMax)
}

/**
 * Returns whether the hirer's budget is likely to match the crew rate.
 * Used to show a "match preview" on the proposal form — returns boolean
 * and a human-readable message WITHOUT revealing the actual crew rate.
 */
export async function previewRateMatch(
  crewProfileId: string,
  budgetMin: number,
  budgetMax: number
): Promise<{ match: boolean; message: string }> {
  const supabase = createServiceClient()

  const { data, error } = await supabase
    .from('crew_profiles')
    .select('day_rate')
    .eq('id', crewProfileId)
    .single()

  if (error || !data) {
    return { match: false, message: 'Could not verify rate compatibility.' }
  }

  const { day_rate } = data

  if (day_rate >= budgetMin && day_rate <= budgetMax) {
    return {
      match: true,
      message: `Budget match — the agreed rate will be set at the highest fair rate within your range.`,
    }
  }

  if (day_rate < budgetMin) {
    return {
      match: true,
      message: `This crew member's rate is within your budget. A competitive rate will be agreed.`,
    }
  }

  return {
    match: false,
    message: `This crew member's rate may be above your stated budget. You can still send the proposal — they can discuss terms directly.`,
  }
}
