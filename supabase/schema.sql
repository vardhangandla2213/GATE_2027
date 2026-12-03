-- One JSON snapshot per authenticated student. RLS ensures students can only
-- read and write the row whose user_id matches their verified auth.uid().
create table if not exists public.user_study_data (
  user_id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.user_study_data enable row level security;

revoke all on table public.user_study_data from anon, authenticated;
grant select, insert, update on table public.user_study_data to authenticated;

drop policy if exists "students read their own study data" on public.user_study_data;
create policy "students read their own study data"
  on public.user_study_data
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "students create their own study data" on public.user_study_data;
create policy "students create their own study data"
  on public.user_study_data
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "students update their own study data" on public.user_study_data;
create policy "students update their own study data"
  on public.user_study_data
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

