create table public.reader_public_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9][a-z0-9-]{2,29}$'),
  display_name text not null check (length(trim(display_name)) between 1 and 80),
  biography text not null default '' check (length(biography) <= 280),
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);
create index reader_public_profiles_public_handle_idx on public.reader_public_profiles(handle) where is_public;
alter table public.reader_public_profiles enable row level security;
revoke all on public.reader_public_profiles from anon, authenticated;
grant select on public.reader_public_profiles to anon, authenticated;
grant insert, update, delete on public.reader_public_profiles to authenticated;
create policy "reader_public_profiles_read_public_or_own" on public.reader_public_profiles for select to anon, authenticated
  using (is_public or user_id = (select auth.uid()));
create policy "reader_public_profiles_insert_own" on public.reader_public_profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "reader_public_profiles_update_own" on public.reader_public_profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "reader_public_profiles_delete_own" on public.reader_public_profiles for delete to authenticated
  using (user_id = (select auth.uid()));
