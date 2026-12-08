# Lectova — Project Instructions for Claude

> App name is **Lectova** (formerly BoardSnap). If the name changes, replace it everywhere.

## What we are building
A mobile-first web app (PWA) for university students. Students photograph the
whiteboard during a lecture. The app turns the photos into clean, complete,
exam-ready notes and files them automatically under **Class → Week → Topic**.
At the end of the semester students revise from these notes in **Exam mode**.

Read these files before writing code:
- `mds/PRODUCT_SPEC.md` — what the app does, screens, user flows
- `mds/TECH_SPEC.md` — stack, database schema, API routes, AI prompt
- `mds/BUILD_PLAN.md` — day-by-day plan; always check which day we are on

## Context
- This is a university entrepreneurship final project. **The app must be built and
  launched in 3 days**; the remaining time is for collecting active users.
- One developer (me) building with Claude. Keep it simple and shippable. Speed
  matters more than perfection: choose the fastest working solution.
- The goal is a **working live demo + real student users**, not a perfect product.

## Rules for Claude
1. **Scope discipline.** Build only what the current day in `mds/BUILD_PLAN.md` needs.
   If I ask for something outside the MVP, remind me and ask if I'm sure.
2. **Mobile first.** Every screen must work well on a phone (375px wide) first.
3. **Simple over clever.** Prefer boring, well-known solutions. No microservices,
   no custom auth, no state-management libraries unless truly needed.
4. **Working at every step.** After each task the app must still run. Tell me how
   to test what you just built (exact steps).
5. **Explain briefly.** I'm learning — after big changes give a 2–3 line summary
   of what changed and why. No long essays.
6. **Never commit secrets.** API keys only in `.env.local`; keep `.env.example` updated.
7. **Handle errors visibly.** Show friendly error messages in the UI (e.g. upload
   failed, AI failed — try again), never a blank screen.
8. **TypeScript strict**, small components, one feature per file where reasonable.

## Tech stack (summary — details in mds/TECH_SPEC.md)
- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase: Auth, Postgres, Storage (for board photos)
- Claude API (vision) to convert board photos → notes (`@anthropic-ai/sdk`)
- Markdown rendering with `react-markdown` + `remark-math` + `rehype-katex`
  (formulas) + code highlighting
- Deploy on Vercel

## Definition of done for the MVP
- [ ] Sign up / log in
- [ ] Add classes and weekly schedule + semester start date
- [ ] Take/upload 1–5 board photos from the phone camera
- [ ] Photo is auto-assigned to the right class + week (editable)
- [ ] AI produces clean notes with formulas (LaTeX) and code formatted
- [ ] Browse notes: Classes → Weeks → Note
- [ ] Share a note with a public link (growth)
- [ ] Deployed on a public URL that works on any phone

Exam mode comes after launch (Phase 2), not in the 3-day build.
