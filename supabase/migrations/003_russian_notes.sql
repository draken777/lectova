-- Run once in Supabase → SQL Editor → New query (adds Russian as a note language).
alter table public.notes drop constraint if exists notes_language_check;
alter table public.notes add constraint notes_language_check check (language in ('en', 'az', 'ru'));
alter table public.profiles drop constraint if exists profiles_note_language_check;
alter table public.profiles add constraint profiles_note_language_check check (note_language in ('en', 'az', 'ru'));
notify pgrst, 'reload schema';
