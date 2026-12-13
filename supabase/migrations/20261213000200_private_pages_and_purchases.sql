-- Chapitres, pages privées et droits d'achat.
-- Le client public n'obtient jamais les chemins Storage; get-preview-pages vérifie puis signe.

create table public.work_chapters (
  id uuid primary key default extensions.gen_random_uuid(),
  work_id uuid not null references public.works(id) on delete cascade,
  chapter_number integer not null check (chapter_number > 0),
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  is_free_preview boolean not null default false,
  is_demo boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (work_id, chapter_number)
);

create index work_chapters_work_idx on public.work_chapters (work_id, chapter_number);
alter table public.work_chapters enable row level security;
revoke all on public.work_chapters from anon, authenticated;

create table public.work_pages (
  id uuid primary key default extensions.gen_random_uuid(),
  chapter_id uuid not null references public.work_chapters(id) on delete cascade,
  page_number integer not null check (page_number > 0),
  storage_path text not null unique,
  is_preview boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (chapter_id, page_number)
);

create index work_pages_chapter_idx on public.work_pages (chapter_id, page_number);
alter table public.work_pages enable row level security;
revoke all on public.work_pages from anon, authenticated;

create table public.purchases (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  work_id uuid not null references public.works(id) on delete restrict,
  chapter_id uuid references public.work_chapters(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'paid', 'refunded', 'failed')),
  amount integer not null check (amount >= 0),
  currency text not null check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  provider text not null default 'simulated',
  provider_reference text,
  is_demo boolean not null default false,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create index purchases_user_work_idx on public.purchases (user_id, work_id, status);
create index purchases_user_chapter_idx on public.purchases (user_id, chapter_id, status);
create unique index purchases_provider_reference_unique
  on public.purchases (provider, provider_reference)
  where provider_reference is not null;
alter table public.purchases enable row level security;
revoke all on public.purchases from anon, authenticated;
grant select on public.purchases to authenticated;

create policy "purchases_read_own"
  on public.purchases for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));

drop policy "works_read_published" on public.works;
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

create policy "private_page_objects_have_no_client_access"
  on storage.objects for select to authenticated
  using (bucket_id = 'work-pages' and false);

create policy "anonymous_cannot_read_private_page_objects"
  on storage.objects for select to anon
  using (bucket_id = 'work-pages' and false);
