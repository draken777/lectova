# Lectova

Snap the whiteboard → get exam-ready notes, filed by Class → Week → Topic.
Specs: `mds/PRODUCT_SPEC.md`, `mds/TECH_SPEC.md`, `mds/BUILD_PLAN.md`, `CLAUDE.md`.

## Day 1 milestone — "log in and add your classes"

| # | Task | Status |
|---|------|--------|
| 1 | Next.js 16 (App Router) + TypeScript strict + Tailwind project | ✅ done |
| 2 | Folder structure from TECH_SPEC §3 with placeholder pages | ✅ done |
| 3 | Supabase helpers (`lib/supabase/client.ts`, `server.ts`, session refresh in `proxy.ts`) + `.env.example` | ✅ done |
| 4 | Accounts: GitHub, Vercel, Supabase, Anthropic Console | you |
| 5 | Run locally, push to GitHub, first Vercel deploy | you (steps below) |
| 6 | `supabase/schema.sql` + private `board-photos` bucket + storage policies + share-link function | ✅ done |
| 7 | Sign up / log in / log out (email + password and Google); protect every page except `/`, login/signup and shared notes | ✅ done |
| 8 | Onboarding (max 3 screens): semester start → classes (name, emoji, color) → weekly slots; reuse on Settings | ✅ done |
| 9 | Add your real 4 classes on your phone | you |

## Day 2 milestone: "photo → notes works"

| # | Task | Status |
|---|------|--------|
| 1 | Snap flow: camera or gallery, 1–5 photos, compress to 1600px JPEG, preview | ✅ done |
| 2 | `lib/autosort.ts` + unit tests (`npm test`); editable class + week dropdowns | ✅ done |
| 3 | Snap from inside a class page (`/snap?classId=…`) files into that class | ✅ done |
| 4 | Upload photos to `board-photos`, create `notes` + `note_photos` rows | ✅ done |
| 5 | `/api/notes/generate` (Claude vision) + note page with formulas and code | ✅ done |
| 6 | Test with real boards from all 4 classes | you |


## Run locally

Needs Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local      # Windows PowerShell: copy .env.example .env.local
# fill in the Supabase values (Supabase → Project Settings → API)
npm run dev
```

Run the unit tests with `npm test`.

Open http://localhost:3000. To test on your phone on the same Wi-Fi:
`npm run dev -- -H 0.0.0.0`, then open `http://<your-PC-IP>:3000` on the phone.

The app runs even before `.env.local` is filled in (pages are placeholders for now).

## Set up Supabase (once)

1. supabase.com → **New project** (region: closest to you, e.g. Frankfurt).
2. **Project Settings → API**: copy the URL, the anon/publishable key and the service role key into `.env.local`.
3. **SQL Editor → New query**: paste all of `supabase/schema.sql` → **Run**. This creates the tables,
   row-level security (everyone sees only their own data), the share-link function and the
   private `board-photos` storage bucket with its policies.
   Already set up before groups existed? Run `supabase/migrations/006_groups.sql` once instead
   (adds groups with 4-letter join codes and notes shared with a group).
4. **Authentication → URL Configuration**: Site URL = `http://localhost:3000` for now (your Vercel URL
   after deploying). Add both to **Redirect URLs** as `http://localhost:3000/**` and
   `https://<your-app>.vercel.app/**`.
5. **Do this before sharing the app: Authentication → Sign In / Providers → Email** → turn off
   "Confirm email". Then sign up logs you straight in. (Supabase's built-in email sender only
   sends a few emails per hour. With confirmation on, the next student sees "email rate limit exceeded".
   To keep confirmation on, set up custom SMTP instead.) `/admin` only opens after signing in with Google,
   because password emails are then unchecked.

### Google sign-in

1. console.cloud.google.com → create a project → **APIs & Services → OAuth consent screen**:
   External, app name Lectova, your email. Add yourself as a test user, or publish the app so anyone can sign in.
2. **Credentials → Create credentials → OAuth client ID** → Web application.
   Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   (Supabase shows this exact URL on the Google provider page).
3. Supabase → **Authentication → Sign In / Providers → Google** → enable, paste the Client ID and
   Client secret → Save.

### Who can see what

- Every table has row-level security: a logged-in user can only read and change their own rows.
- Shared notes: when a note has a `share_id`, anyone with the link can read **that one note**
  through the `get_shared_note()` function. Nobody can list all shared notes. The share page
  itself (`/s/<shareId>`) is built on Day 3.

## Deploy to Vercel

1. The code lives in the private repo `github.com/draken777/lectova` (get updates with `git pull` or VS Code's Sync button).
2. vercel.com → **Add New → Project** → import the repo. Framework is detected as Next.js.
3. Under **Environment Variables**, add every key from `.env.example` with your real values.
4. **Deploy**. Every push to the repo's default branch redeploys automatically.
5. In Supabase → Authentication → URL Configuration, set the Site URL to your Vercel URL.

## Folder map

```
app/            pages (landing, auth, onboarding, library, class, note, snap, settings)
components/     PageShell, AuthForm, GoogleButton, LogoutButton, ComingSoon (placeholders get replaced day by day)
lib/env.ts      reads env vars with a friendly error
lib/supabase/   client.ts (browser), server.ts (server + admin), proxy.ts (session refresh)
proxy.ts        Next.js 16 "proxy" (formerly middleware): refreshes the Supabase session
supabase/       schema.sql (run it in the Supabase SQL editor)
app/auth/callback  finishes Google sign-in and email confirmation
```
