-- Lectova database schema. Run once in Supabase → SQL Editor → New query → Run.
-- Safe to read top to bottom: tables, row-level security, share links, storage.

-- ───────────────────────── Tables ─────────────────────────

-- profiles: one per user (created automatically on sign up, see trigger below)
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  semester_start date not null default current_date,
  timezone text not null default 'Asia/Baku',
  note_language text not null default 'en' check (note_language in ('en', 'az', 'ru')),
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
  end_time time not null,
  check (end_time > start_time)
);

create table notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  class_id uuid not null references classes on delete cascade,
  week_number smallint not null,
  topic text,                      -- e.g. 'Variable arguments'
  content_md text,                 -- AI-generated markdown
  status text not null default 'processing'
    check (status in ('processing', 'ready', 'failed')),
  error text,
  language text not null default 'en' check (language in ('en', 'az', 'ru')),  -- language the AI writes in
  taken_at timestamptz not null default now(),
  share_id text unique,            -- public share link; null = not shared
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table note_photos (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references notes on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  storage_path text not null,      -- path in 'board-photos' bucket: {user_id}/{note_id}/{n}.jpg
  position smallint not null default 0
);

create index on classes (user_id);
create index on class_slots (user_id);
create index on notes (user_id, class_id, week_number);
create index on note_photos (note_id);

-- keep notes.updated_at fresh
create function set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger notes_updated_at before update on notes
  for each row execute function set_updated_at();

-- create a profile row for every new user (email or Google)
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ─────────────── Row level security: users only see their own rows ───────────────
alter table profiles    enable row level security;
alter table classes     enable row level security;
alter table class_slots enable row level security;
alter table notes       enable row level security;
alter table note_photos enable row level security;

create policy "own profile" on profiles    for all to authenticated using (auth.uid() = id)      with check (auth.uid() = id);
create policy "own classes" on classes     for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own slots"   on class_slots for all to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (select 1 from classes c where c.id = class_id and c.user_id = auth.uid()));
create policy "own notes" on notes for all to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (select 1 from classes c where c.id = class_id and c.user_id = auth.uid()));
create policy "own photos" on note_photos for all to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id
    and storage_path like auth.uid()::text || '/%' and storage_path not like '%..%'
    and exists (select 1 from notes n where n.id = note_id and n.user_id = auth.uid()));

-- Table access for logged-in users (row-level security above still limits them to their own rows).
-- Explicit so it works even when "Grant API access to new tables automatically" is off.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on profiles, classes, class_slots, notes, note_photos to authenticated;

-- ─────────────── Share links: anyone with the link can read that one note ───────────────
-- No public policy on the tables (that would let people list every shared note).
-- Instead, this function returns a single note only if you know its share_id.
create function get_shared_note(p_share_id text)
returns table (
  topic text,
  content_md text,
  week_number smallint,
  class_name text,
  class_emoji text,
  class_color text,
  taken_at timestamptz,
  photo_paths text[]
)
language sql stable security definer set search_path = '' as $$
  select n.topic, n.content_md, n.week_number, c.name, c.emoji, c.color, n.taken_at,
         coalesce(array(select p.storage_path from public.note_photos p
                        where p.note_id = n.id and p.user_id = n.user_id
                          and p.storage_path like n.user_id::text || '/%' and p.storage_path not like '%..%'
                        order by p.position), '{}')
  from public.notes n
  join public.classes c on c.id = n.class_id and c.user_id = n.user_id
  where n.share_id = p_share_id
    and p_share_id is not null
    and length(p_share_id) >= 12
    and n.status = 'ready'
$$;

revoke execute on function get_shared_note(text) from public;
grant execute on function get_shared_note(text) to anon, authenticated;
-- Photos on the shared page are shown with short-lived signed URLs made on the server.

-- ─────────────── Storage: private bucket, own folder only ───────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('board-photos', 'board-photos', false, 8388608, array['image/jpeg'])
on conflict (id) do nothing;

create policy "read own board photos" on storage.objects for select to authenticated
  using (bucket_id = 'board-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "upload own board photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'board-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "update own board photos" on storage.objects for update to authenticated
  using (bucket_id = 'board-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "delete own board photos" on storage.objects for delete to authenticated
  using (bucket_id = 'board-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ─────────────── Daily free-notes limit (see DAILY_NOTE_LIMIT) ───────────────
create table ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
create index ai_usage_user_time on ai_usage (user_id, created_at);
alter table ai_usage enable row level security;
create policy "read own usage" on ai_usage for select to authenticated using (auth.uid() = user_id);
create policy "add own usage" on ai_usage for insert to authenticated with check (auth.uid() = user_id);
grant select, insert on ai_usage to authenticated;
