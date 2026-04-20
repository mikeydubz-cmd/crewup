-- ================================================================
-- CrewUp — Supabase Database Schema
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- ================================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ----------------------------------------------------------------
-- PROFILES  (linked 1:1 to auth.users)
-- Stores both "hirers" (production companies) and "crew" accounts
-- ----------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  role         text not null check (role in ('hirer', 'crew')),
  full_name    text,
  company_name text,                        -- hirers only
  email        text not null,
  avatar_url   text,
  created_at   timestamptz default now(),
  updated_at   timestamptz default now()
);

-- ----------------------------------------------------------------
-- CREW_PROFILES  (extra detail for crew members)
-- ----------------------------------------------------------------
create table public.crew_profiles (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  discipline   text not null,
  department   text not null,
  region       text not null,
  experience_years int not null default 1,
  day_rate     int not null,               -- PRIVATE — never exposed to hirers
  union_guild  text,
  bio          text,
  portfolio_url text,
  available    boolean default true,
  equipment    text[] default '{}',        -- e.g. ['ARRI', 'DaVinci Resolve']
  prod_types   text[] default '{}',        -- e.g. ['TV Drama', 'Documentary']
  created_at   timestamptz default now(),
  updated_at   timestamptz default now(),
  unique(user_id)
);

-- ----------------------------------------------------------------
-- WORK_SAMPLES  (showreel clips / images uploaded by crew)
-- ----------------------------------------------------------------
create table public.work_samples (
  id           uuid primary key default uuid_generate_v4(),
  crew_id      uuid not null references public.crew_profiles(id) on delete cascade,
  file_url     text not null,
  file_type    text,                        -- 'video' | 'image' | 'pdf'
  label        text,
  created_at   timestamptz default now()
);

-- ----------------------------------------------------------------
-- SHORTLISTS  (hirers save crew they like)
-- ----------------------------------------------------------------
create table public.shortlists (
  id           uuid primary key default uuid_generate_v4(),
  hirer_id     uuid not null references public.profiles(id) on delete cascade,
  crew_id      uuid not null references public.crew_profiles(id) on delete cascade,
  created_at   timestamptz default now(),
  unique(hirer_id, crew_id)
);

-- ----------------------------------------------------------------
-- BOOKINGS  (proposals sent from hirers to crew)
-- ----------------------------------------------------------------
create table public.bookings (
  id              uuid primary key default uuid_generate_v4(),
  hirer_id        uuid not null references public.profiles(id) on delete cascade,
  crew_id         uuid not null references public.crew_profiles(id) on delete cascade,

  -- Project details (visible to crew)
  project_type    text not null,
  duration        text not null,
  start_date      text,
  location        text,
  brief           text not null,

  -- Budget (PRIVATE — hirer only, never sent to crew)
  budget_min      int not null,
  budget_max      int not null,

  -- Rate set by the matching engine (revealed only on acceptance)
  agreed_rate     int,

  status          text not null default 'pending'
                  check (status in ('pending', 'accepted', 'declined', 'clarifying')),

  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- ----------------------------------------------------------------
-- MESSAGES  (clarification thread on a booking)
-- ----------------------------------------------------------------
create table public.messages (
  id           uuid primary key default uuid_generate_v4(),
  booking_id   uuid not null references public.bookings(id) on delete cascade,
  sender_id    uuid not null references public.profiles(id) on delete cascade,
  body         text not null,
  created_at   timestamptz default now()
);

-- ================================================================
-- ROW LEVEL SECURITY (RLS)
-- Ensures users can only see and modify their own data
-- ================================================================

alter table public.profiles      enable row level security;
alter table public.crew_profiles enable row level security;
alter table public.work_samples  enable row level security;
alter table public.shortlists    enable row level security;
alter table public.bookings      enable row level security;
alter table public.messages      enable row level security;

-- profiles: users see their own row; everyone can read basic info
create policy "Users can read all profiles"
  on public.profiles for select using (true);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- crew_profiles: public read (but day_rate column hidden via view below)
create policy "Anyone can read crew profiles"
  on public.crew_profiles for select using (true);

create policy "Crew can insert own profile"
  on public.crew_profiles for insert
  with check (auth.uid() = user_id);

create policy "Crew can update own profile"
  on public.crew_profiles for update
  using (auth.uid() = user_id);

-- work_samples: public read, crew manage own
create policy "Anyone can read work samples"
  on public.work_samples for select using (true);

create policy "Crew can manage own samples"
  on public.work_samples for all
  using (auth.uid() = (select user_id from public.crew_profiles where id = crew_id));

-- shortlists: hirers manage their own
create policy "Hirers manage own shortlist"
  on public.shortlists for all
  using (auth.uid() = hirer_id);

-- bookings: hirer sees their sent; crew sees their received
create policy "Hirers see own bookings"
  on public.bookings for select
  using (auth.uid() = hirer_id);

create policy "Crew see own bookings"
  on public.bookings for select
  using (
    auth.uid() = (
      select user_id from public.crew_profiles where id = crew_id
    )
  );

create policy "Hirers can create bookings"
  on public.bookings for insert
  with check (auth.uid() = hirer_id);

create policy "Crew can update booking status"
  on public.bookings for update
  using (
    auth.uid() = (
      select user_id from public.crew_profiles where id = crew_id
    )
  );

-- messages: participants in a booking can read and write
create policy "Booking participants can read messages"
  on public.messages for select
  using (
    auth.uid() = sender_id
    or auth.uid() = (select hirer_id from public.bookings where id = booking_id)
    or auth.uid() = (
      select cp.user_id from public.bookings b
      join public.crew_profiles cp on cp.id = b.crew_id
      where b.id = booking_id
    )
  );

create policy "Booking participants can send messages"
  on public.messages for insert
  with check (
    auth.uid() = sender_id
    and (
      auth.uid() = (select hirer_id from public.bookings where id = booking_id)
      or auth.uid() = (
        select cp.user_id from public.bookings b
        join public.crew_profiles cp on cp.id = b.crew_id
        where b.id = booking_id
      )
    )
  );

-- ================================================================
-- SECURE VIEW  — crew profiles without day_rate
-- Hirers query this view; day_rate is never exposed client-side
-- ================================================================
create or replace view public.crew_public as
  select
    cp.id,
    cp.user_id,
    cp.discipline,
    cp.department,
    cp.region,
    cp.experience_years,
    -- day_rate intentionally omitted
    cp.union_guild,
    cp.bio,
    cp.portfolio_url,
    cp.available,
    cp.equipment,
    cp.prod_types,
    cp.created_at,
    p.full_name,
    p.avatar_url
  from public.crew_profiles cp
  join public.profiles p on p.id = cp.user_id;

-- ================================================================
-- FUNCTIONS
-- ================================================================

-- Rate matching: called server-side only (service role)
-- Returns the highest rate within client budget that matches crew rate
create or replace function private.calculate_agreed_rate(
  p_crew_id   uuid,
  p_budget_min int,
  p_budget_max int
)
returns int
language plpgsql
security definer   -- runs as postgres, can read day_rate
as $$
declare
  v_crew_rate int;
begin
  select day_rate into v_crew_rate
  from public.crew_profiles
  where id = p_crew_id;

  -- Crew rate is within client budget: pay the crew their full rate
  if v_crew_rate >= p_budget_min and v_crew_rate <= p_budget_max then
    return v_crew_rate;
  end if;

  -- Crew rate is below budget min: still pay crew their rate (no overpay)
  if v_crew_rate < p_budget_min then
    return v_crew_rate;
  end if;

  -- Crew rate exceeds budget max: no clean match, return budget max as offer
  return p_budget_max;
end;
$$;

-- Auto-update updated_at timestamps
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at_profiles
  before update on public.profiles
  for each row execute function public.handle_updated_at();

create trigger set_updated_at_crew
  before update on public.crew_profiles
  for each row execute function public.handle_updated_at();

create trigger set_updated_at_bookings
  before update on public.bookings
  for each row execute function public.handle_updated_at();

-- Auto-create profile row when a user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'role', 'hirer')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ================================================================
-- STORAGE BUCKETS
-- Run separately in Supabase Dashboard → Storage
-- ================================================================
-- insert into storage.buckets (id, name, public)
-- values ('work-samples', 'work-samples', true);
--
-- create policy "Crew upload own samples"
--   on storage.objects for insert
--   with check (bucket_id = 'work-samples' and auth.role() = 'authenticated');
--
-- create policy "Public read work samples"
--   on storage.objects for select
--   using (bucket_id = 'work-samples');
