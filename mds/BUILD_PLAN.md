# BoardSnap — Fast Build Plan (3 days build → 11 days users)

**Days 1–3: build and launch. Days 4–14: get active users, improve, pitch.**
Rule: **the app is live and in classmates' hands by the end of Day 3.**
Each build block has a prompt you can paste into Claude. Work in long focused
sessions; test on your real phone after every block.

---

## PHASE 1 — BUILD (Days 1–3)

### Day 1 — Foundation (goal: log in and add your classes)

**Morning — setup (≈2 h)**
- [ ] Show the one-paragraph pitch to the teacher (or message them) — get a yes
- [ ] Send the survey to all 4 class group chats (PITCH_AND_USERS.md §3)
- [ ] Accounts: GitHub, Vercel, Supabase, Anthropic Console (API key + ~$5 credit)

> Prompt 1: "Read CLAUDE.md, mds/PRODUCT_SPEC.md and mds/TECH_SPEC.md. We are on Day 1
> of a 3-day build. Set up a Next.js App Router project with TypeScript and
> Tailwind, the folder structure from TECH_SPEC, Supabase client helpers and
> .env.example. Give me exact steps to run it locally and deploy to Vercel."

**Afternoon — database + auth (≈3 h)**
- [ ] Run `supabase/schema.sql`, create private `board-photos` bucket + policies
- [ ] Sign up / log in / log out; protected pages redirect to login
- [ ] Deploy to Vercel — the live URL works

> Prompt 2: "Create supabase/schema.sql from TECH_SPEC plus storage policies for
> the board-photos bucket. Build email + password sign up, login and logout, and
> protect every page except the landing page."

**Evening — onboarding (≈2–3 h)**
- [ ] Semester start date, add classes (name, emoji, color), weekly time slots
- [ ] Add your own 4 classes with real times

> Prompt 3: "Build onboarding: semester start date, classes (name, emoji, color),
> and weekly time slots per class. Keep it to max 3 short screens, mobile first.
> Reuse the same components on the settings page."

✅ End of Day 1: you can sign up on your phone and see your 4 classes.

---

### Day 2 — The core 🔥 (goal: photo → notes works)

**Morning — snap flow + auto-sort (≈3 h)**
- [ ] Camera / pick 1–5 photos, compress, preview
- [ ] `lib/autosort.ts` with unit tests; editable class + week dropdowns
- [ ] Upload photos, create `notes` + `note_photos` rows

> Prompt 4: "Build the snap flow from TECH_SPEC §6 steps 1–3 and auto-sort from
> §5 with unit tests. Big camera button on the home screen."

**Afternoon — AI notes (≈3 h)**
- [ ] `/api/notes/generate` with the prompt from TECH_SPEC §7
- [ ] Note page: markdown + LaTeX formulas + code highlighting; loading and "try again" states

> Prompt 5: "Implement /api/notes/generate and lib/ai/boardToNotes.ts from
> TECH_SPEC §7, and the note page with react-markdown, KaTeX and code
> highlighting. Show 'Reading the board…' while processing and 'Try again' on failure."

**Evening — test with real boards (≈2 h)**
- [ ] Test with real board photos from Physics 1, Linear Algebra, PP1 and Entrepreneurship
- [ ] Bad photos too (angle, glare, far away). Improve the prompt if needed

✅ End of Day 2: you snap a real board and get good notes on your phone.

---

### Day 3 — Finish + LAUNCH 🚀 (goal: classmates using it tonight)

**Morning — library + editing (≈3 h)**
- [ ] Home: class cards → class page (weeks) → note page
- [ ] Edit text, rename topic, move to another class/week, regenerate, delete

> Prompt 6: "Build the library: class cards on home with note counts, class page
> grouped by week, and note actions: edit, rename topic, move class/week,
> regenerate, delete."

**Afternoon — share link + landing page (≈2–3 h)**
- [ ] Public read-only share link for a note, with a "Make your own notes with BoardSnap" button
      (this is your growth engine — every shared note brings new users)
- [ ] Simple landing page: headline, 3 benefits, screenshot, "Start free"
- [ ] Basic PWA manifest + icon (Add to home screen)

> Prompt 7: "Add a public share link for notes (share_id) with a read-only page
> and a sign-up call to action. Build a simple landing page and a PWA manifest
> with an icon."

**Evening — launch (≈1–2 h)**
- [ ] Final test on 2 different phones (one iPhone, one Android if possible)
- [ ] Post the launch message in all class group chats (PITCH_AND_USERS.md §4)
- [ ] Personally send it to 15–20 friends

✅ End of Day 3: live app, first 10+ sign-ups.

### Feature freeze for Phase 1
NOT in the 3-day build: Exam mode, search, teacher features, offline, native app.
If you fall behind, cut in this order: PWA → share link → edit (keep delete).
**Never cut:** auto-sort, AI notes, library.

---

## PHASE 2 — ACTIVE USERS (Days 4–14)

Target by the final: **50+ sign-ups, 20+ weekly active users, 200+ notes.**
"Active" = made at least one note this week.

### Days 4–5 — Watch and fix
- [ ] Sit with 3–5 users while they use it in or after a lecture. Note what confuses them
- [ ] Fix the top 3 problems each day (only small fixes)
- [ ] Every lecture: snap the board yourself and share the notes in the class group
      with the share link — the most powerful way to get users

### Days 6–7 — Exam mode (the second "wow" + reason to come back)
- [ ] `/api/exam` + exam page: summary by week, formula sheet, practice questions with hidden answers
- [ ] Announce it: "Finals coming? Exam mode turns your board photos into practice questions"

> Prompt 8: "Build Exam mode from PRODUCT_SPEC F8 and TECH_SPEC §8."

### Days 8–9 — Second push
- [ ] Post in faculty / university groups beyond your 4 classes
- [ ] Ask every active user to invite 2 friends from their other classes
- [ ] Find 1–2 "class ambassadors" in other groups who share their notes
- [ ] Add a simple admin stats page or SQL queries: sign-ups, active users, notes, auto-sort accuracy

### Day 10 — Feedback + numbers
- [ ] Send the feedback survey (PITCH_AND_USERS.md §5)
- [ ] Collect 3–5 real user quotes and before/after examples (board photo → notes)
- [ ] Write down your final numbers

### Days 11–12 — Pitch deck
- [ ] Build the deck (PITCH_AND_USERS.md §6) with real numbers, quotes and screenshots
- [ ] Record a 60-second backup demo video

### Day 13 — Rehearse
- [ ] Run the full pitch + live demo twice; time it
- [ ] Prepare answers to likely teacher questions (PITCH_AND_USERS.md §7)

### Day 14 — Final 🎤
- [ ] No new code. Have demo notes ready for every class. Present.

---

## Daily user routine (Days 4–14, 20 min/day)
1. Snap the board in your lectures and share notes in the class group.
2. Message 3 new people personally.
3. Check stats: new sign-ups, notes today, who stopped using it → ask them why.
