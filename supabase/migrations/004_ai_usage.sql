-- Run once in Supabase → SQL Editor → New query (daily free-notes limit).
-- One row per AI run (new note or regenerate). Users can read and add their own rows, never delete them.
create table if not exists public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_user_time on public.ai_usage (user_id, created_at);
alter table public.ai_usage enable row level security;
create policy "read own usage" on public.ai_usage for select to authenticated using (auth.uid() = user_id);
create policy "add own usage" on public.ai_usage for insert to authenticated with check (auth.uid() = user_id);
grant select, insert on public.ai_usage to authenticated;
notify pgrst, 'reload schema';
