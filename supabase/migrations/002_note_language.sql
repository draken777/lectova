-- Run once in Supabase → SQL Editor (adds the note language feature).
alter table public.notes
  add column if not exists language text not null default 'en' check (language in ('en', 'az'));
alter table public.profiles
  add column if not exists note_language text not null default 'en' check (note_language in ('en', 'az'));
notify pgrst, 'reload schema';
