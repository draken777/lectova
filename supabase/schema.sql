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

-- ═════════════════════ Groups: share notes with classmates (same as migrations/006_groups.sql) ═════════════════════
-- ───────────────────────── Tables ─────────────────────────
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  code text not null unique check (code ~ '^[A-Z]{4}$'),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists group_members_user on public.group_members (user_id);

alter table public.notes add column if not exists group_id uuid references public.groups on delete set null;
create index if not exists notes_group on public.notes (group_id, taken_at desc) where group_id is not null;

-- ───────────────────────── Helpers ─────────────────────────
-- Security definer so policies can use it without looping back into group_members' own policy.
create or replace function public.is_group_member(p_group_id uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members m
    where m.group_id = p_group_id and m.user_id = auth.uid()
  )
$$;
revoke execute on function public.is_group_member(uuid) from public;
grant execute on function public.is_group_member(uuid) to authenticated;

-- ─────────────── Row level security ───────────────
alter table public.groups enable row level security;
alter table public.group_members enable row level security;

drop policy if exists "members see group" on public.groups;
create policy "members see group" on public.groups for select to authenticated
  using (public.is_group_member(id));

drop policy if exists "owner renames group" on public.groups;
create policy "owner renames group" on public.groups for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "members see members" on public.group_members;
create policy "members see members" on public.group_members for select to authenticated
  using (public.is_group_member(group_id));

-- Creating, joining and leaving go through the functions below (no direct insert/delete).
grant select, update on public.groups to authenticated;
grant select on public.group_members to authenticated;

-- Notes: still only your own, and you can only post into a group you are in.
drop policy if exists "own notes" on public.notes;
create policy "own notes" on public.notes for all to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.classes c where c.id = class_id and c.user_id = auth.uid())
    and (group_id is null or public.is_group_member(group_id))
  );

-- ─────────────── Create / join / leave ───────────────
-- Letters only, without I and O (easy to mix up with 1 and 0 when read off a phone).
create or replace function public.create_group(p_name text)
returns table (id uuid, code text)
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_code text;
  v_id uuid;
  v_letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ';
begin
  if v_uid is null then raise exception 'not logged in'; end if;
  if char_length(v_name) not between 1 and 60 then raise exception 'name must be 1-60 characters'; end if;
  if (select count(*) from public.groups g where g.owner_id = v_uid) >= 20 then
    raise exception 'group limit reached';
  end if;

  for attempt in 1..50 loop
    v_code := '';
    for i in 1..4 loop
      v_code := v_code || substr(v_letters, 1 + floor(random() * length(v_letters))::int, 1);
    end loop;
    begin
      insert into public.groups (name, code, owner_id) values (v_name, v_code, v_uid) returning groups.id into v_id;
      exit;
    exception when unique_violation then
      v_id := null; -- code taken, try another
    end;
  end loop;
  if v_id is null then raise exception 'could not create a code, try again'; end if;

  insert into public.group_members (group_id, user_id) values (v_id, v_uid);
  return query select v_id, v_code;
end $$;

-- Returns the group id, or null when no group has that code.
create or replace function public.join_group(p_code text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then raise exception 'not logged in'; end if;
  select g.id into v_id from public.groups g where g.code = upper(btrim(coalesce(p_code, '')));
  if v_id is null then return null; end if;
  insert into public.group_members (group_id, user_id) values (v_id, v_uid) on conflict do nothing;
  return v_id;
end $$;

-- Leaving takes your notes out of the group (they stay in your own library).
-- The last member to leave deletes the group.
create or replace function public.leave_group(p_group_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not logged in'; end if;
  update public.notes set group_id = null where group_id = p_group_id and user_id = v_uid;
  delete from public.group_members where group_id = p_group_id and user_id = v_uid;
  if not exists (select 1 from public.group_members m where m.group_id = p_group_id) then
    delete from public.groups g where g.id = p_group_id;
  end if;
end $$;

-- ─────────────── Reading a group (members only) ───────────────
create or replace function public.get_group_members(p_group_id uuid)
returns table (user_id uuid, full_name text, is_owner boolean, is_me boolean, joined_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select m.user_id, p.full_name, m.user_id = g.owner_id, m.user_id = auth.uid(), m.joined_at
  from public.group_members m
  join public.groups g on g.id = m.group_id
  left join public.profiles p on p.id = m.user_id
  where m.group_id = p_group_id and public.is_group_member(p_group_id)
  order by m.joined_at
$$;

-- Everyone's notes in the group, newest first. Others' notes only once they are ready.
create or replace function public.get_group_notes(p_group_id uuid)
returns table (
  id uuid,
  topic text,
  status text,
  week_number smallint,
  taken_at timestamptz,
  preview text,
  author_name text,
  is_mine boolean,
  class_name text,
  class_emoji text,
  class_color text
)
language sql stable security definer set search_path = '' as $$
  select n.id, n.topic, n.status, n.week_number, n.taken_at, left(n.content_md, 600),
         p.full_name, n.user_id = auth.uid(), c.name, c.emoji, c.color
  from public.notes n
  join public.classes c on c.id = n.class_id and c.user_id = n.user_id
  left join public.profiles p on p.id = n.user_id
  where n.group_id = p_group_id
    and public.is_group_member(p_group_id)
    and (n.status = 'ready' or n.user_id = auth.uid())
  order by n.taken_at desc
  limit 300
$$;

-- One group note, for a member who is not its author.
create or replace function public.get_group_note(p_note_id uuid)
returns table (
  id uuid,
  group_id uuid,
  group_name text,
  topic text,
  content_md text,
  week_number smallint,
  taken_at timestamptz,
  author_name text,
  class_name text,
  class_emoji text,
  class_color text,
  photo_paths text[]
)
language sql stable security definer set search_path = '' as $$
  select n.id, g.id, g.name, n.topic, n.content_md, n.week_number, n.taken_at, p.full_name,
         c.name, c.emoji, c.color,
         coalesce(array(select ph.storage_path from public.note_photos ph
                        where ph.note_id = n.id and ph.user_id = n.user_id
                          and ph.storage_path like n.user_id::text || '/%' and ph.storage_path not like '%..%'
                        order by ph.position), '{}')
  from public.notes n
  join public.groups g on g.id = n.group_id
  join public.classes c on c.id = n.class_id and c.user_id = n.user_id
  left join public.profiles p on p.id = n.user_id
  where n.id = p_note_id
    and n.status = 'ready'
    and public.is_group_member(n.group_id)
$$;

-- ─────────────── Board photos of group notes ───────────────
-- Members may open (sign URLs for) the photos of notes posted to their groups.
create index if not exists note_photos_path on public.note_photos (storage_path);

create or replace function public.can_read_group_photo(p_path text)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.note_photos ph
    join public.notes n on n.id = ph.note_id
    where ph.storage_path = p_path
      and ph.user_id = n.user_id
      and n.group_id is not null
      and n.status = 'ready'
      and public.is_group_member(n.group_id)
  )
$$;
revoke execute on function public.can_read_group_photo(text) from public;
grant execute on function public.can_read_group_photo(text) to authenticated;

drop policy if exists "read group board photos" on storage.objects;
create policy "read group board photos" on storage.objects for select to authenticated
  using (bucket_id = 'board-photos' and public.can_read_group_photo(name));

revoke execute on function public.create_group(text) from public;
revoke execute on function public.join_group(text) from public;
revoke execute on function public.leave_group(uuid) from public;
revoke execute on function public.get_group_members(uuid) from public;
revoke execute on function public.get_group_notes(uuid) from public;
revoke execute on function public.get_group_note(uuid) from public;
grant execute on function public.create_group(text) to authenticated;
grant execute on function public.join_group(text) to authenticated;
grant execute on function public.leave_group(uuid) to authenticated;
grant execute on function public.get_group_members(uuid) to authenticated;
grant execute on function public.get_group_notes(uuid) to authenticated;
grant execute on function public.get_group_note(uuid) to authenticated;

