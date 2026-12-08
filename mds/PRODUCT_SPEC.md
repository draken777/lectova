# BoardSnap — Product Spec

## 1. Problem
Students struggle to stay focused for a full lecture. Instead of writing notes,
most students (including the founder) take a photo of the board at the end of the
lesson. Those photos get lost in the phone gallery between selfies and screenshots
and are almost never used again. When exams come, students have no usable notes.

## 2. Solution
BoardSnap: **take a photo of the board — get organized, exam-ready notes.**
- Photos are turned into full, readable notes by AI (handwriting, formulas, code).
- Notes are filed automatically by **class and week** using the student's schedule.
- Before exams, **Exam mode** collects a whole class into a summary + practice questions.

## 3. Target users
- **Primary:** university students who photograph the board (start with our own
  classes: Entrepreneurship Focus 2, Physics 1, Linear Algebra, PP1).
- Subjects with formulas and code (math, physics, programming) benefit the most.

## 4. Key differentiators
1. **Built only for board photos** — not a general note app.
2. **Auto-sort:** the app knows from the photo time + schedule which class and
   week it belongs to. Zero typing.
3. **Understands technical content:** formulas rendered properly (LaTeX), code
   formatted, diagrams described.
4. **Semester structure:** Class → Week → Topic, ready for exam revision.

## 5. Features

### MVP (Days 1–3) — must have
| # | Feature | Details |
|---|---------|---------|
| F1 | Auth | Email + password (or magic link) via Supabase |
| F2 | Onboarding | Semester start date; add classes (name, color, emoji); add weekly time slots for each class |
| F3 | Snap | Big camera button. Take or pick 1–5 photos. Opens phone camera directly |
| F4 | Auto-sort | Uses photo time (or upload time) + schedule → suggests class + week number. Student can change it. Optional topic field (AI suggests a topic title) |
| F5 | AI notes | Photos → structured markdown notes: title, key points, explanations, formulas (LaTeX), code blocks, "possible exam questions" section |
| F6 | Library | Home: list of classes → weeks → notes. Each note shows the generated notes + original photos (tap to zoom) |
| F7 | Edit / regenerate | Student can edit note text, rename topic, move to another class/week, regenerate |
| F10 | Share note | Public read-only link to a note with a sign-up button (growth engine) |

### After launch (Days 4–14) — only if MVP works
| # | Feature | Details |
|---|---------|---------|
| F8 | Exam mode | Pick a class (and weeks) → one combined summary + 10 practice questions with answers |
| F9 | Search | Search across all notes |
| F11 | PWA polish | Splash screen, better icon (basic manifest ships on Day 3) |

### Later — do NOT build now (mention in pitch as roadmap)
- Class sharing (one student snaps, whole class gets notes)
- Teacher dashboard
- Audio recording of the lecture linked to notes
- Offline mode, native apps

## 6. Screens
1. **Landing page** — headline, 3 benefits, "Start free" button, short demo GIF.
2. **Sign up / Log in**
3. **Onboarding** — (a) semester start date, (b) add classes, (c) weekly schedule grid.
4. **Home (Library)** — class cards with color/emoji + note count; big floating 📸 Snap button.
5. **Snap flow** — camera/pick photos → preview thumbnails → "Detected: PP1 · Week 13" (editable dropdowns) → topic (optional) → "Make notes" → loading state ("Reading the board…") → note page.
6. **Class page** — weeks list (Week 1…15), each with its notes.
7. **Note page** — rendered notes (formulas, code), original photos strip, edit / regenerate / move / delete.
8. **Exam mode** (after launch) — choose class + weeks → summary + practice questions.
9. **Settings** — classes & schedule, semester start, log out.

## 7. Main user flow (the demo)
1. Student opens BoardSnap during PP1 on Monday 10:40.
2. Taps 📸, takes 2 photos of the board.
3. App shows: **"PP1 · Week 13"** (auto-detected). Student taps "Make notes".
4. ~10 seconds later: clean notes titled "Variable Arguments in C" with explanation,
   code example formatted, and 3 possible exam questions.
5. Notes appear in Library → PP1 → Week 13.
6. Before the final: Exam mode → PP1 → all weeks → summary + practice questions.

## 8. Success metrics (for the final presentation)
- Number of sign-ups
- Weekly active users (snapped at least once this week)
- Total photos converted / notes created
- % of auto-sort suggestions accepted without change
- Survey: "Would you be disappointed if BoardSnap disappeared?" (% very disappointed)

## 9. Business model (for the pitch)
- **Free:** up to 30 notes per month.
- **Premium (~$2–3/month or student price):** unlimited notes, Exam mode, export to PDF.
- Later: university / department licenses.
