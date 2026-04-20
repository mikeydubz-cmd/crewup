# CrewUp — Production Talent Platform

A Next.js 14 web app for production companies and broadcasters to find, shortlist and book freelance crew across TV, film, radio, podcast, advertising, post-production and beyond.

---

## Tech Stack

| Layer | Tool |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Database + Auth | Supabase (Postgres + RLS) |
| Email | Resend |
| Hosting | Vercel |

---

## Project Structure

```
crewup/
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Home — crew search
│   │   ├── shortlist/page.tsx          # Shortlist
│   │   ├── bookings/page.tsx           # Bookings
│   │   ├── profile/page.tsx            # Crew profile setup
│   │   ├── auth/
│   │   │   ├── login/page.tsx
│   │   │   ├── signup/page.tsx
│   │   │   └── callback/route.ts       # Magic link handler
│   │   └── api/
│   │       ├── crew/route.ts           # GET — search crew
│   │       ├── bookings/
│   │       │   ├── route.ts            # GET + POST bookings
│   │       │   └── [id]/route.ts       # PATCH status, POST message
│   │       └── proposals/
│   │           └── rate-preview/route.ts  # Rate match preview
│   ├── components/
│   │   ├── layout/NavBar.tsx
│   │   └── ui/
│   │       ├── CrewSearch.tsx          # Filters + cards (client)
│   │       ├── CrewCard.tsx
│   │       ├── CrewDetailModal.tsx
│   │       ├── ProposalModal.tsx       # Booking proposal form
│   │       ├── BookingsView.tsx        # Sent + received bookings
│   │       ├── ShortlistView.tsx
│   │       └── CrewProfileForm.tsx
│   ├── lib/
│   │   ├── supabase.ts                 # Browser + server clients
│   │   ├── rateEngine.ts              # ⚠ SERVER ONLY — rate matching
│   │   └── email.ts                   # Resend email helpers
│   ├── types/index.ts                  # All TypeScript types
│   └── middleware.ts                   # Auth + route protection
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql      # Full DB schema + RLS
└── .env.local.example                  # Environment variable template
```

---

## Setup Guide

### Step 1 — Clone and install

```bash
git clone https://github.com/your-org/crewup.git
cd crewup
npm install
```

### Step 2 — Create a Supabase project

1. Go to **https://supabase.com** → New project
2. Pick a name (e.g. `crewup-prod`), set a database password, choose a region
3. Wait ~2 minutes for provisioning

### Step 3 — Run the database schema

1. In your Supabase dashboard, go to **SQL Editor → New Query**
2. Paste the entire contents of `supabase/migrations/001_initial_schema.sql`
3. Click **Run**

This creates all tables, views, RLS policies, functions, and triggers.

### Step 4 — Create a storage bucket (for showreels / work samples)

In Supabase Dashboard → **Storage → New bucket**:
- Name: `work-samples`
- Public: ✅ Yes

Then go to **SQL Editor** and run:
```sql
create policy "Crew upload own samples"
  on storage.objects for insert
  with check (bucket_id = 'work-samples' and auth.role() = 'authenticated');

create policy "Public read work samples"
  on storage.objects for select
  using (bucket_id = 'work-samples');
```

### Step 5 — Configure environment variables

```bash
cp .env.local.example .env.local
```

Fill in `.env.local`:

```env
# From Supabase Dashboard → Settings → API
NEXT_PUBLIC_SUPABASE_URL=https://peadzigffjtjtwbdbmja.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_secret_blIO27N6mbvFU0Rn88qq1A_X1Jbw9jh
SUPABASE_SERVICE_ROLE_KEY=sb_publishable_Xo4iVcW6etG-OQhBcM6cGA_X6gOJgGm

# From https://resend.com/api-keys
RESEND_API_KEY=re_your_key
EMAIL_FROM=noreply@yourdomain.com

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

⚠️ **The service role key bypasses RLS — never expose it to the client. It's only used in API Route Handlers.**

### Step 6 — Configure Supabase Auth

In Supabase Dashboard → **Authentication → URL Configuration**:
- Site URL: `http://localhost:3000` (dev) / `https://crewup.co.uk` (prod)
- Redirect URLs: add `http://localhost:3000/auth/callback` and `https://crewup.co.uk/auth/callback`

### Step 7 — Run locally

```bash
npm run dev
```

Open **http://localhost:3000**

---

## Deploy to Vercel

### Step 1 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial CrewUp build"
git remote add origin https://github.com/your-org/crewup.git
git push -u origin main
```

### Step 2 — Connect to Vercel

1. Go to **https://vercel.com** → Add New Project
2. Import your GitHub repo
3. Framework: **Next.js** (auto-detected)
4. Click **Deploy** — first deploy will fail (no env vars yet, that's fine)

### Step 3 — Add environment variables to Vercel

In Vercel Dashboard → your project → **Settings → Environment Variables**, add all five keys from your `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
RESEND_API_KEY
EMAIL_FROM
NEXT_PUBLIC_APP_URL    ← set this to your Vercel URL e.g. https://crewup.vercel.app
```

### Step 4 — Redeploy

In Vercel → **Deployments → Redeploy** (or push a small commit).

### Step 5 — Add a custom domain (optional)

Vercel Dashboard → **Settings → Domains** → add `crewup.co.uk`
Follow the DNS instructions (usually a CNAME or A record at your registrar).

---

## Key Security Notes

| Concern | How it's handled |
|---|---|
| Crew day rates never exposed | Stored in `crew_profiles.day_rate`, never in `crew_public` view. Rate matching runs in a server-side API route using the service role key. |
| Budget never sent to crew | `budget_min` / `budget_max` stripped from all GET responses. Only `agreed_rate` is returned, and only after acceptance. |
| Row Level Security | Every table has RLS enabled. Users can only read/write their own data. |
| Auth | Supabase handles sessions, JWTs, and refresh tokens. Middleware protects server-rendered pages. |
| Service role key | Used only in `src/lib/supabase.ts → createServiceClient()`, called only from API Route Handlers — never imported in client components. |

---

## Extending CrewUp

**Add real file uploads**
In `CrewProfileForm.tsx`, replace the file input handler with:
```ts
const { data } = await supabase.storage
  .from('work-samples')
  .upload(`${userId}/${file.name}`, file)
const url = supabase.storage.from('work-samples').getPublicUrl(data.path).data.publicUrl
```

**Add real-time message updates**
Replace polling with Supabase Realtime:
```ts
supabase.channel('messages')
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, payload => {
    // update local state
  })
  .subscribe()
```

**Add calendar / availability**
Add an `availability` table with date ranges, and surface this on crew cards and the booking proposal form.

---

## Local Development Commands

```bash
npm run dev      # Start dev server on :3000
npm run build    # Production build
npm run lint     # ESLint check
```
