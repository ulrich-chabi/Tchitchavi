-- Fondations du catalogue public Tchitchavi.
-- Les contenus de lecture restent dans work-pages, privé par défaut.

create extension if not exists pgcrypto with schema extensions;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'reader' check (role in ('reader', 'creator', 'admin')),
  display_name text,
  preferred_language text not null default 'fr' check (preferred_language in ('fr', 'en')),
  preferred_currency text not null default 'XOF' check (preferred_currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_platform_admin() from public;
grant execute on function public.is_platform_admin() to anon, authenticated;

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

create policy "profiles_read_own"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_platform_admin()));

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, preferred_language)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    case when new.raw_user_meta_data ->> 'preferred_language' = 'en' then 'en' else 'fr' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

create table public.creators (
  id uuid primary key default extensions.gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  display_name text not null,
  country text not null,
  biography text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'suspended')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.creators enable row level security;
revoke all on public.creators from anon, authenticated;
grant select on public.creators to anon, authenticated;
grant insert, update, delete on public.creators to authenticated;

create policy "creators_read_public_profiles"
  on public.creators for select to anon, authenticated
  using (status = 'published' or is_demo or profile_id = (select auth.uid()) or (select public.is_platform_admin()));
create policy "creators_insert_own"
  on public.creators for insert to authenticated
  with check (profile_id = (select auth.uid()) and not is_demo);
create policy "creators_update_own"
  on public.creators for update to authenticated
  using (profile_id = (select auth.uid()) or (select public.is_platform_admin()))
  with check (profile_id = (select auth.uid()) or (select public.is_platform_admin()));
create policy "creators_delete_own"
  on public.creators for delete to authenticated
  using (profile_id = (select auth.uid()) or (select public.is_platform_admin()));

create table public.works (
  id uuid primary key default extensions.gen_random_uuid(),
  creator_id uuid references public.creators(id) on delete restrict,
  title text not null check (length(title) between 1 and 160),
  creator_name text not null,
  country text not null,
  genre text not null,
  format text not null check (format in ('Manga', 'BD', 'Comics', 'Webtoon')),
  language text not null,
  price integer not null default 0 check (price >= 0),
  chapter_count integer not null default 0 check (chapter_count >= 0),
  page_count integer not null default 0 check (page_count >= 0),
  description text not null default '',
  long_description text not null default '',
  cover_style text not null default 'coral',
  cover_mark text not null default '✳',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  is_demo boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index works_public_catalogue_idx on public.works (published_at desc) where status = 'published';
create index works_creator_idx on public.works (creator_id);

alter table public.works enable row level security;
revoke all on public.works from anon, authenticated;
grant select on public.works to anon, authenticated;
grant insert, update, delete on public.works to authenticated;

create policy "works_read_published"
  on public.works for select to anon, authenticated
  using (
    status = 'published'
    or exists (
      select 1 from public.purchases p
      where p.work_id = works.id and p.user_id = (select auth.uid()) and p.status = 'paid'
    )
    or (creator_id is not null and exists (
      select 1 from public.creators c
      where c.id = works.creator_id and c.profile_id = (select auth.uid())
    ))
    or (select public.is_platform_admin())
  );
create policy "works_insert_creator_owned"
  on public.works for insert to authenticated
  with check (
    not is_demo
    and creator_id is not null
    and exists (
      select 1 from public.creators c
      where c.id = works.creator_id and c.profile_id = (select auth.uid())
        and c.display_name = works.creator_name and c.country = works.country
    )
  );
create policy "works_update_creator_owned"
  on public.works for update to authenticated
  using (
    (creator_id is not null and exists (
      select 1 from public.creators c
      where c.id = works.creator_id and c.profile_id = (select auth.uid())
    ))
    or (select public.is_platform_admin())
  )
  with check (
    (not is_demo and creator_id is not null and exists (
      select 1 from public.creators c
      where c.id = works.creator_id and c.profile_id = (select auth.uid())
        and c.display_name = works.creator_name and c.country = works.country
    ))
    or (select public.is_platform_admin())
  );
create policy "works_delete_creator_owned"
  on public.works for delete to authenticated
  using (
    (creator_id is not null and exists (
      select 1 from public.creators c
      where c.id = works.creator_id and c.profile_id = (select auth.uid())
    ))
    or (select public.is_platform_admin())
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('work-covers', 'work-covers', true, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('work-pages', 'work-pages', false, 15728640, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "public_read_work_covers"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'work-covers');

create policy "public_read_creator_avatars"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars');
