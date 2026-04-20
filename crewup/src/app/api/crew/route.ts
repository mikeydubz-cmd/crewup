// src/app/api/crew/route.ts
// GET /api/crew?discipline=Director&region=London&prod_types=Film,TV+Drama
// Returns crew_public view rows (no day_rate)

import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  const supabase = createServerClient()
  const { searchParams } = req.nextUrl

  const discipline   = searchParams.get('discipline')
  const regions      = searchParams.get('region')?.split(',').filter(Boolean)
  const prodTypes    = searchParams.get('prod_types')?.split(',').filter(Boolean)
  const equipment    = searchParams.get('equipment')?.split(',').filter(Boolean)
  const maxExp       = searchParams.get('max_exp') ? Number(searchParams.get('max_exp')) : null
  const availOnly    = searchParams.get('available') === 'true'

  // Query the public view — day_rate is not in this view
  let query = supabase.from('crew_public').select('*')

  if (discipline)          query = query.eq('discipline', discipline)
  if (availOnly)           query = query.eq('available', true)
  if (maxExp !== null)     query = query.lte('experience_years', maxExp)
  if (regions?.length)     query = query.in('region', regions)
  if (prodTypes?.length)   query = query.overlaps('prod_types', prodTypes)
  if (equipment?.length)   query = query.overlaps('equipment', equipment)

  const { data, error } = await query.order('experience_years', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ crew: data })
}
