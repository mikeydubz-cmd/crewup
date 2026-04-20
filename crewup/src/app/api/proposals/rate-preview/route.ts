// src/app/api/proposals/rate-preview/route.ts
// POST /api/proposals/rate-preview
// Returns match status WITHOUT revealing crew day_rate

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { previewRateMatch } from '@/lib/rateEngine'

export async function POST(req: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

  const { crew_id, budget_min, budget_max } = await req.json()

  if (!crew_id || !budget_min || !budget_max) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
  }

  const result = await previewRateMatch(crew_id, budget_min, budget_max)
  // Note: result contains only { match: boolean, message: string }
  // The actual crew rate is never included
  return NextResponse.json(result)
}
