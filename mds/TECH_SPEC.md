# Lectova — Technical Spec

## 1. Stack
| Layer | Choice | Why |
|-------|--------|-----|
| Framework | Next.js (App Router), TypeScript | One codebase for frontend + API routes; deploys easily on Vercel |
| Styling | Tailwind CSS | Fast mobile-first UI |
| Auth / DB / Files | Supabase (Auth, Postgres, Storage) | Free tier, row-level security, simple JS client |
| AI | Claude API with vision (`@anthropic-ai/sdk`), model `claude-haiku-5-5` (fixed in `lib/ai/boardToNotes.ts`) | Reads handwriting, formulas and code from images well |
| Markdown | `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `rehype-highlight` | Renders formulas + code |
| Hosting | Vercel | Free, auto-deploy from GitHub |

> Note: the Claude **API** is billed separately from a Claude Max subscription.
> Create an API key at console.anthropic.com and add a small amount of credit.
> Each photo → notes call costs roughly a few cents. Check current pricing.

## 2. Environment variables (`.env.example`)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=     # server only, never expose to the browser
ANTHROPIC_API_KEY=             # server only
```

## 3. Folder structure
```
app/
  page.tsx                  # landing
  (auth)/login/page.tsx
  (auth)/signup/page.tsx
  onboarding/page.tsx
  library/page.tsx          # home: class cards
  class/[classId]/page.tsx  # weeks list
  note/[noteId]/page.tsx    # rendered note
  snap/page.tsx             # snap flow
  exam/page.tsx             # after launch
  settings/page.tsx
  api/notes/generate/route.ts   # photos -> AI notes
  api/notes/[id]/regenerate/route.ts
  api/exam/route.ts             # after launch
components/
  SnapButton.tsx  PhotoPicker.tsx  ClassCard.tsx  NoteView.tsx
  ScheduleGrid.tsx  ClassWeekPicker.tsx  LoadingBoard.tsx
lib/
  supabase/client.ts  supabase/server.ts
  autosort.ts          # detect class + week from time
  ai/boardToNotes.ts   # Claude call + prompt
  image.ts             # client-side resize/compress
supabase/
  schema.sql
```

## 4. Database schema (`supabase/schema.sql`)
```sql
-- profiles: one per user
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  semester_start date not null default current_date,
  timezone text not null default 'Asia/Baku',
  created_at timestamptz default now()
);

create table classes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,              -- e.g. 'PP1'
  color text default '#6366f1',
  emoji text default '📘',
  created_at timestamptz default now()
);

-- weekly time slots, e.g. PP1 every Monday 10:00-11:50
create table class_slots (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  weekday smallint not null check (weekday between 1 and 7), -- 1=Mon ... 7=Sun
  start_time time not null,
  end_time time not null
);

create table notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  class_id uuid not null references classes on delete cascade,
  week_number smallint not null,
  topic text,                      -- e.g. 'Variable arguments'
  content_md text,                 -- AI-generated markdown
  status text not null default 'processing', -- processing | ready | failed
  error text,
  taken_at timestamptz not null default now(),
  share_id text unique,            -- public share link (Day 3)
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table note_photos (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references notes on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  storage_path text not null,      -- path in 'board-photos' bucket
  position smallint not null default 0
);

-- Row level security: users only see their own rows
alter table profiles    enable row level security;
alter table classes     enable row level security;
alter table class_slots enable row level security;
alter table notes       enable row level security;
alter table note_photos enable row level security;

create policy "own profile" on profiles    for all using (auth.uid() = id)      with check (auth.uid() = id);
create policy "own classes" on classes     for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own slots"   on class_slots for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own notes"   on notes       for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own photos"  on note_photos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```
Storage: private bucket `board-photos`, path `{user_id}/{note_id}/{n}.jpg`,
policy: users can read/write only under their own `user_id/` folder.

## 5. Auto-sort logic (`lib/autosort.ts`)
Input: photo time (`File.lastModified`, fallback = now), user's slots, semester_start, timezone.
1. Convert time to user's timezone → weekday (1–7) + time of day.
2. Find a slot on that weekday where `start_time - 15min <= time <= end_time + 30min`
   (students often snap right after class ends).
3. If found → that class. If not → the class with the nearest slot that day;
   if none that day → no suggestion (student picks).
4. `week_number = floor(days_between(semester_start, date) / 7) + 1`, clamp to 1..20.
5. Return `{ classId | null, weekNumber, confidence: 'high' | 'low' }`.
   UI always shows the suggestion in editable dropdowns.
Write unit tests for this file (edge cases: before semester start, exactly at
slot end, Sunday, no slots).

## 6. Snap → notes pipeline
1. **Client:** pick 1–5 images (`<input type="file" accept="image/*" capture="environment" multiple>`).
   Resize to max 1600px long side, JPEG quality 0.8 (`lib/image.ts`) to save time and cost.
2. **Client:** run auto-sort → show class/week dropdowns + optional topic.
   If the snap was started from inside a class page (`/snap?classId=…`), pre-select that class
   and only auto-detect the week. The weekly schedule is optional (onboarding lets users skip it).
3. **Client:** create note row (`status='processing'`), upload photos to Storage,
   insert `note_photos`, then `POST /api/notes/generate { noteId }`.
4. **Server route:** verify user owns the note → download photos from Storage →
   send to Claude (images as base64 + prompt below) → save `content_md`,
   set `topic` (if empty, use AI title), `status='ready'`. On error: `status='failed'`, save error.
5. **Client:** navigate to note page; show `LoadingBoard` while `processing`
   (poll every 2s or use Supabase realtime); show "Try again" if `failed`.
Set the route's `maxDuration` to 60 seconds.

## 7. AI prompt (`lib/ai/boardToNotes.ts`)
System prompt:
```
You turn photos of a university lecture whiteboard into clear, complete study notes.

Course: {className}. Week {weekNumber}. Topic (may be empty): {topic}.

Rules:
- Read everything on the board: text, handwriting, formulas, code, diagrams.
- Combine all photos into ONE note, in logical order. Remove duplicates between photos.
- Expand short board points into full, simple explanations a student can revise from,
  but never invent facts that contradict the board. If something is unreadable, write [unclear].
- Formulas: LaTeX, inline $...$ and block $$...$$.
- Code: fenced code blocks with the language (e.g. ```c).
- Diagrams: describe them briefly in words, or as a small table if suitable.
- Write in the same language as the board.

Output format (markdown only, no preamble):
# <short topic title>
## Summary
<3–5 sentences>
## Notes
<structured sections with headings, bullet points, formulas, code>
## Key terms
<term — one-line definition>
## Possible exam questions
<3–5 questions>
```
Parse the first `# ` heading as the suggested topic title.

## 8. Exam mode (after launch) — `POST /api/exam`
Input: `classId`, `weekNumbers[]`. Load those notes' `content_md` (trim if very long),
ask Claude for: combined summary by week, formula sheet (if any), 10 practice
questions with answers (hidden behind "Show answer"). Cache result per request is fine.

## 9. Non-functional
- Mobile first; test on a real phone every day.
- All server routes check the logged-in user.
- Limit: 5 photos per note, 8 MB per photo before resize.
- Simple usage counter per user (notes this month) — needed for the free plan story.
- Basic analytics: count sign-ups, notes created, active users (a SQL query is enough).
