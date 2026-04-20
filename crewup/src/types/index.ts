// ─────────────────────────────────────────────────────────────
// CrewUp — shared TypeScript types
// ─────────────────────────────────────────────────────────────

export type UserRole = 'hirer' | 'crew'
export type BookingStatus = 'pending' | 'accepted' | 'declined' | 'clarifying'

// ── Database row shapes ──────────────────────────────────────

export interface Profile {
  id: string
  role: UserRole
  full_name: string | null
  company_name: string | null
  email: string
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface CrewProfile {
  id: string
  user_id: string
  discipline: string
  department: string
  region: string
  experience_years: number
  day_rate: number          // NEVER sent to client — server-side only
  union_guild: string | null
  bio: string | null
  portfolio_url: string | null
  available: boolean
  equipment: string[]
  prod_types: string[]
  created_at: string
  updated_at: string
}

// Public-safe version — no day_rate
export interface CrewPublic {
  id: string
  user_id: string
  discipline: string
  department: string
  region: string
  experience_years: number
  union_guild: string | null
  bio: string | null
  portfolio_url: string | null
  available: boolean
  equipment: string[]
  prod_types: string[]
  created_at: string
  full_name: string | null
  avatar_url: string | null
}

export interface WorkSample {
  id: string
  crew_id: string
  file_url: string
  file_type: 'video' | 'image' | 'pdf' | null
  label: string | null
  created_at: string
}

export interface ShortlistEntry {
  id: string
  hirer_id: string
  crew_id: string
  created_at: string
  crew_profiles?: CrewPublic   // joined
}

export interface Booking {
  id: string
  hirer_id: string
  crew_id: string
  project_type: string
  duration: string
  start_date: string | null
  location: string | null
  brief: string
  budget_min: number          // NEVER sent to crew
  budget_max: number          // NEVER sent to crew
  agreed_rate: number | null  // revealed only on acceptance
  status: BookingStatus
  created_at: string
  updated_at: string
  // Joined fields
  crew_profiles?: CrewPublic
  profiles?: Profile
  messages?: Message[]
}

export interface Message {
  id: string
  booking_id: string
  sender_id: string
  body: string
  created_at: string
  profiles?: Profile          // joined sender info
}

// ── API request/response shapes ──────────────────────────────

export interface CreateBookingRequest {
  crew_id: string
  project_type: string
  duration: string
  start_date: string
  location: string
  brief: string
  budget_min: number
  budget_max: number
}

export interface UpdateBookingStatusRequest {
  booking_id: string
  status: BookingStatus
}

export interface SendMessageRequest {
  booking_id: string
  body: string
}

export interface CreateCrewProfileRequest {
  discipline: string
  department: string
  region: string
  experience_years: number
  day_rate: number
  union_guild?: string
  bio?: string
  portfolio_url?: string
  equipment: string[]
  prod_types: string[]
}

// ── Filter / search types ────────────────────────────────────

export interface CrewFilters {
  discipline?: string
  region?: string[]
  prod_types?: string[]
  equipment?: string[]
  max_experience?: number
  min_rate?: number
  max_rate?: number
  available_only?: boolean
}

// ── Supabase database helper type ────────────────────────────

export type Database = {
  public: {
    Tables: {
      profiles:      { Row: Profile }
      crew_profiles: { Row: CrewProfile }
      work_samples:  { Row: WorkSample }
      shortlists:    { Row: ShortlistEntry }
      bookings:      { Row: Booking }
      messages:      { Row: Message }
    }
    Views: {
      crew_public: { Row: CrewPublic }
    }
  }
}
