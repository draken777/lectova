-- Run once in Supabase → SQL Editor → New query (security hardening, Dec 2026).
-- Safe to run more than once.
--
-- Fixes: a user could point their own rows at someone else's data, because the
-- policies only checked user_id. Most important: a crafted photo row on a shared
-- note could make the share page sign a URL for another user's board photo.

-- 1. Notes may only be filed under your own class.
drop policy if exists "own notes" on public.notes;
create policy "own notes" on public.notes for all to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.classes c where c.id = class_id and c.user_id = auth.uid())
  );

-- 2. Time slots may only belong to your own class.
drop policy if exists "own slots" on public.class_slots;
create policy "own slots" on public.class_slots for all to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from public.classes c where c.id = class_id and c.user_id = auth.uid())
  );

-- 3. Photo rows may only belong to your own note and point inside your own storage folder.
drop policy if exists "own photos" on public.note_photos;
create policy "own photos" on public.note_photos for all to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and storage_path like auth.uid()::text || '/%'
    and storage_path not like '%..%'
    and exists (select 1 from public.notes n where n.id = note_id and n.user_id = auth.uid())
  );

-- 4. Share links: only return photos that live in the note owner's own folder,
--    and only the owner's photo rows (belt and braces on top of 3).
create or replace function public.get_shared_note(p_share_id text)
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
                        where p.note_id = n.id
                          and p.user_id = n.user_id
                          and p.storage_path like n.user_id::text || '/%'
                          and p.storage_path not like '%..%'
                        order by p.position), '{}')
  from public.notes n
  join public.classes c on c.id = n.class_id and c.user_id = n.user_id
  where n.share_id = p_share_id
    and p_share_id is not null
    and length(p_share_id) >= 12
    and n.status = 'ready'
$$;
revoke execute on function public.get_shared_note(text) from public;
grant execute on function public.get_shared_note(text) to anon, authenticated;

-- 5. The app only uploads JPEGs; refuse anything else in the photo bucket.
update storage.buckets
  set allowed_mime_types = array['image/jpeg'], file_size_limit = 8388608, public = false
  where id = 'board-photos';

notify pgrst, 'reload schema';
