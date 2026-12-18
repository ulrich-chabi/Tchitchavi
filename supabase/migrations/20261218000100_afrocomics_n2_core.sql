-- ============================================================================
-- AFROCOMICS (by Web Label) — Schéma N2 (Produit Test temps réel)
-- Architecture propre : Auth, Profils, Créateurs, Œuvres, Chapitres, Planches
-- privées, Tarification libre + Révisions post-lancement, Abonnements,
-- Achats, Bibliothèque synchronisée, Validation unique Web Label (1re sortie).
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

-- ----------------------------------------------------------------------------
-- 1. SCHÉMA PRIVÉ (non exposé via Data API) : helpers SECURITY DEFINER + rate limit
-- ----------------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table private.edge_rate_limits (
  key_hash text primary key check (length(key_hash) = 64),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0)
);
create index edge_rate_limits_window_idx on private.edge_rate_limits (window_started_at);
alter table private.edge_rate_limits enable row level security;
revoke all on private.edge_rate_limits from public, anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 2. PROFILS UTILISATEURS (liés à auth.users, rôle non modifiable par le client)
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'reader' check (role in ('reader', 'creator', 'admin')),
  display_name text not null default '' check (length(display_name) <= 80),
  preferred_currency text not null default 'EUR' check (preferred_currency in ('EUR', 'USD', 'XOF')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helpers d'autorisation dans private (avec auth.uid() vérifié à l'intérieur)
create or replace function private.is_platform_admin()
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
revoke all on function private.is_platform_admin() from public, anon, authenticated;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(new.email, ''), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, preferred_currency) on public.profiles to authenticated;

create policy "profiles_select_own_or_admin"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_platform_admin()));

create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- 3. CRÉATEURS (annuaire /createurs + profil créateur)
-- ----------------------------------------------------------------------------
create table public.creators (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id) on delete set null,
  display_name text not null check (length(trim(display_name)) between 1 and 80),
  bio text not null default '' check (length(bio) <= 600),
  city text not null default '' check (length(city) <= 80),
  country text not null default '' check (length(country) <= 80),
  avatar_url text not null default '',
  accent_hex text not null default '#FF5336',
  status text not null default 'published' check (status in ('draft', 'published', 'suspended')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index creators_status_idx on public.creators (status);
create index creators_profile_id_idx on public.creators (profile_id);

create or replace function private.owns_creator(p_creator_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.creators c
    where c.id = p_creator_id
      and c.profile_id = (select auth.uid())
  );
$$;
revoke all on function private.owns_creator(uuid) from public, anon, authenticated;

alter table public.creators enable row level security;
revoke all on public.creators from public, anon, authenticated;
grant select on public.creators to anon, authenticated;
grant insert, update, delete on public.creators to authenticated;

create policy "creators_select_public_or_own"
  on public.creators for select to anon, authenticated
  using (
    status = 'published'
    or profile_id = (select auth.uid())
    or (select private.is_platform_admin())
  );

create policy "creators_insert_own"
  on public.creators for insert to authenticated
  with check (profile_id = (select auth.uid()) and not is_demo);

create policy "creators_update_own_or_admin"
  on public.creators for update to authenticated
  using (profile_id = (select auth.uid()) or (select private.is_platform_admin()))
  with check (
    (profile_id = (select auth.uid()) and not is_demo)
    or (select private.is_platform_admin())
  );

create policy "creators_delete_own_or_admin"
  on public.creators for delete to authenticated
  using (
    (profile_id = (select auth.uid()) and not is_demo)
    or (select private.is_platform_admin())
  );

-- ----------------------------------------------------------------------------
-- 4. ŒUVRES (tarification 100 % libre sans plafond + 1re validation Web Label)
-- ----------------------------------------------------------------------------
create table public.works (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  creator_id uuid not null references public.creators(id) on delete restrict,
  title text not null check (length(trim(title)) between 1 and 120),
  creator_name text not null check (length(trim(creator_name)) between 1 and 80),
  genre text not null check (genre in ('Action', 'Fantasy', 'Science-fiction', 'Aventure', 'Humour', 'Romance')),
  summary text not null default '' check (length(summary) <= 600),
  cover_url text not null default '',
  accent_hex text not null default '#FF5336',
  pricing_model text not null default 'free' check (pricing_model in ('free', 'purchase', 'subscription')),
  price_cents integer not null default 0 check (price_cents >= 0),
  subscription_cadence text not null default 'daily-1' check (subscription_cadence in ('unlimited', 'daily-1', 'weekly-3', 'weekly-1')),
  subscriber_price_policy text not null default 'notice-30d' check (subscriber_price_policy in ('notice-30d', 'grandfather-existing', 'immediate-drop')),
  status text not null default 'draft' check (status in ('draft', 'pending_review', 'published', 'rejected')),
  first_approved_at timestamptz,
  review_note text not null default '' check (length(review_note) <= 1000),
  chapter_count integer not null default 0 check (chapter_count >= 0),
  page_count integer not null default 0 check (page_count >= 0),
  popularity_rank integer not null default 100,
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index works_status_pop_idx on public.works (status, popularity_rank asc);
create index works_creator_id_idx on public.works (creator_id);
create index works_genre_idx on public.works (genre) where status = 'published';

create or replace function private.owns_work(p_work_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.works w
    join public.creators c on c.id = w.creator_id
    where w.id = p_work_id
      and c.profile_id = (select auth.uid())
  );
$$;
revoke all on function private.owns_work(uuid) from public, anon, authenticated;

-- Garde-fou serveur Web Label : impossible de contourner la 1re validation
create or replace function private.enforce_work_moderation_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_admin boolean;
begin
  -- Autoriser service_role (Edge Functions / seed) et admins Web Label
  if current_user in ('service_role', 'postgres', 'supabase_admin') then
    return new;
  end if;

  v_is_admin := private.is_platform_admin();

  if tg_op = 'INSERT' then
    if not v_is_admin then
      new.is_demo := false;
      new.first_approved_at := null;
      new.review_note := '';
      new.is_featured := false;
      if new.status not in ('draft', 'pending_review') then
        new.status := 'pending_review';
      end if;
    end if;
  elsif tg_op = 'UPDATE' then
    new.updated_at := now();
    if not v_is_admin then
      new.is_demo := old.is_demo;
      new.first_approved_at := old.first_approved_at;
      new.review_note := old.review_note;
      new.is_featured := old.is_featured;
      -- Si l'œuvre n'a JAMAIS été approuvée une 1re fois par Web Label, elle passe en file d'attente
      if old.first_approved_at is null and new.status = 'published' then
        new.status := 'pending_review';
      end if;
    end if;
    if new.status = 'published' and old.published_at is null then
      new.published_at := now();
    end if;
  end if;

  if new.pricing_model = 'free' then
    new.price_cents := 0;
  end if;

  return new;
end;
$$;
revoke all on function private.enforce_work_moderation_guard() from public, anon, authenticated;

create trigger trg_works_moderation_guard
  before insert or update on public.works
  for each row execute function private.enforce_work_moderation_guard();

alter table public.works enable row level security;
revoke all on public.works from public, anon, authenticated;
grant select on public.works to anon, authenticated;
grant insert, update, delete on public.works to authenticated;

create policy "works_select_public_or_owner_or_admin"
  on public.works for select to anon, authenticated
  using (
    status = 'published'
    or (select private.owns_creator(creator_id))
    or (select private.is_platform_admin())
  );

create policy "works_insert_owner"
  on public.works for insert to authenticated
  with check (not is_demo and (select private.owns_creator(creator_id)));

create policy "works_update_owner_or_admin"
  on public.works for update to authenticated
  using (
    (select private.owns_creator(creator_id))
    or (select private.is_platform_admin())
  )
  with check (
    (not is_demo and (select private.owns_creator(creator_id)))
    or (select private.is_platform_admin())
  );

create policy "works_delete_owner_or_admin"
  on public.works for delete to authenticated
  using (
    (not is_demo and (select private.owns_creator(creator_id)))
    or (select private.is_platform_admin())
  );

-- ----------------------------------------------------------------------------
-- 5. CHAPITRES & PLANCHES PRIVÉES (work_pages jamais lisible en direct par lecteur)
-- ----------------------------------------------------------------------------
create table public.work_chapters (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.works(id) on delete cascade,
  chapter_number integer not null check (chapter_number > 0),
  title text not null check (length(trim(title)) between 1 and 120),
  status text not null default 'draft' check (status in ('draft', 'published')),
  is_free boolean not null default false,
  author_note text not null default '' check (length(author_note) <= 1000),
  plate_count integer not null default 0 check (plate_count >= 0),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index work_chapters_work_num_idx on public.work_chapters (work_id, chapter_number);

alter table public.work_chapters enable row level security;
revoke all on public.work_chapters from public, anon, authenticated;
grant select on public.work_chapters to anon, authenticated;
grant insert, update, delete on public.work_chapters to authenticated;

create policy "work_chapters_select_public_or_owner"
  on public.work_chapters for select to anon, authenticated
  using (
    (
      status = 'published'
      and exists (select 1 from public.works w where w.id = work_id and w.status = 'published')
    )
    or (select private.owns_work(work_id))
    or (select private.is_platform_admin())
  );

create policy "work_chapters_insert_owner"
  on public.work_chapters for insert to authenticated
  with check (not is_demo and (select private.owns_work(work_id)));

create policy "work_chapters_update_owner_or_admin"
  on public.work_chapters for update to authenticated
  using ((select private.owns_work(work_id)) or (select private.is_platform_admin()))
  with check ((not is_demo and (select private.owns_work(work_id))) or (select private.is_platform_admin()));

create policy "work_chapters_delete_owner_or_admin"
  on public.work_chapters for delete to authenticated
  using ((not is_demo and (select private.owns_work(work_id))) or (select private.is_platform_admin()));

create table public.work_pages (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.work_chapters(id) on delete cascade,
  work_id uuid not null references public.works(id) on delete cascade,
  page_number integer not null check (page_number > 0),
  storage_path text not null,
  file_name text not null default '',
  origin text not null default 'upload' check (origin in ('upload', 'pdf', 'preset')),
  from_double_spread boolean not null default false,
  maybe_blank boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create index work_pages_chapter_num_idx on public.work_pages (chapter_id, page_number);
create index work_pages_work_idx on public.work_pages (work_id);

alter table public.work_pages enable row level security;
revoke all on public.work_pages from public, anon, authenticated;
grant select, insert, update, delete on public.work_pages to authenticated;

-- Les lecteurs n'accèdent JAMAIS à work_pages directement : seule l'Edge Function
-- get-chapter-pages vérifie les droits et délivre des URL signées de 90 s.
create policy "work_pages_owner_or_admin_select"
  on public.work_pages for select to authenticated
  using ((select private.owns_work(work_id)) or (select private.is_platform_admin()));

create policy "work_pages_owner_insert"
  on public.work_pages for insert to authenticated
  with check (not is_demo and (select private.owns_work(work_id)));

create policy "work_pages_owner_update"
  on public.work_pages for update to authenticated
  using ((select private.owns_work(work_id)) or (select private.is_platform_admin()))
  with check ((not is_demo and (select private.owns_work(work_id))) or (select private.is_platform_admin()));

create policy "work_pages_owner_delete"
  on public.work_pages for delete to authenticated
  using ((not is_demo and (select private.owns_work(work_id))) or (select private.is_platform_admin()));

-- Maintien automatique des compteurs chapitres / planches
create or replace function private.recompute_work_counts(p_work_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.work_chapters wc
  set plate_count = (
    select count(*)::integer from public.work_pages wp where wp.chapter_id = wc.id
  )
  where wc.work_id = p_work_id;

  update public.works w
  set
    chapter_count = greatest(
      (select count(*)::integer from public.work_chapters wc where wc.work_id = p_work_id and wc.status = 'published'),
      (select count(*)::integer from public.work_chapters wc where wc.work_id = p_work_id)
    ),
    page_count = coalesce(
      (select sum(wc.plate_count)::integer from public.work_chapters wc where wc.work_id = p_work_id),
      0
    ),
    updated_at = now()
  where w.id = p_work_id;
end;
$$;
revoke all on function private.recompute_work_counts(uuid) from public, anon, authenticated;

create or replace function private.trg_sync_counts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.recompute_work_counts(coalesce(new.work_id, old.work_id));
  return coalesce(new, old);
end;
$$;
revoke all on function private.trg_sync_counts() from public, anon, authenticated;

create trigger trg_chapters_sync_counts
  after insert or update of status or delete on public.work_chapters
  for each row execute function private.trg_sync_counts();

create trigger trg_pages_sync_counts
  after insert or delete on public.work_pages
  for each row execute function private.trg_sync_counts();

-- ----------------------------------------------------------------------------
-- 6. HISTORIQUE DES RÉVISIONS TARIFAIRES POST-LANCEMENT (inflation / promos)
-- ----------------------------------------------------------------------------
create table public.price_revisions (
  id uuid primary key default gen_random_uuid(),
  work_id uuid not null references public.works(id) on delete cascade,
  changed_by uuid references public.profiles(id) on delete set null,
  previous_model text not null,
  previous_price_cents integer not null check (previous_price_cents >= 0),
  previous_cadence text,
  next_model text not null,
  next_price_cents integer not null check (next_price_cents >= 0),
  next_cadence text,
  reason text not null default '' check (length(reason) <= 300),
  subscriber_policy text,
  created_at timestamptz not null default now()
);

create index price_revisions_work_idx on public.price_revisions (work_id, created_at desc);

alter table public.price_revisions enable row level security;
revoke all on public.price_revisions from public, anon, authenticated;
grant select, insert on public.price_revisions to authenticated;

create policy "price_revisions_select_owner_or_admin"
  on public.price_revisions for select to authenticated
  using ((select private.owns_work(work_id)) or (select private.is_platform_admin()));

create policy "price_revisions_insert_owner_or_admin"
  on public.price_revisions for insert to authenticated
  with check (
    (changed_by = (select auth.uid()) and (select private.owns_work(work_id)))
    or (select private.is_platform_admin())
  );

-- ----------------------------------------------------------------------------
-- 7. ACHATS & ABONNEMENTS LECTEURS (écriture serveur uniquement — Pilier P03)
-- ----------------------------------------------------------------------------
create table public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  work_id uuid not null references public.works(id) on delete restrict,
  status text not null default 'paid' check (status in ('pending', 'paid', 'refunded', 'failed')),
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'EUR' check (currency in ('EUR', 'USD', 'XOF')),
  payment_method text not null default 'card' check (payment_method in ('card', 'paypal', 'apple', 'google')),
  provider text not null default 'sandbox' check (provider in ('sandbox', 'stripe', 'paypal')),
  provider_reference text,
  is_demo boolean not null default false,
  paid_at timestamptz default now(),
  created_at timestamptz not null default now()
);

create index purchases_user_work_idx on public.purchases (user_id, work_id, status);
create index purchases_work_idx on public.purchases (work_id);
create unique index purchases_provider_ref_uniq
  on public.purchases (provider, provider_reference)
  where provider_reference is not null;

alter table public.purchases enable row level security;
revoke all on public.purchases from public, anon, authenticated;
grant select on public.purchases to authenticated;

create policy "purchases_select_own_or_creator_or_admin"
  on public.purchases for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.owns_work(work_id))
    or (select private.is_platform_admin())
  );

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  work_id uuid not null references public.works(id) on delete restrict,
  status text not null default 'active' check (status in ('active', 'cancelled', 'expired')),
  cadence text not null check (cadence in ('unlimited', 'daily-1', 'weekly-3', 'weekly-1')),
  price_cents integer not null check (price_cents >= 0),
  locked_price_cents integer not null check (locked_price_cents >= 0),
  pending_price_cents integer check (pending_price_cents is null or pending_price_cents >= 0),
  pending_price_effective_at timestamptz,
  currency text not null default 'EUR' check (currency in ('EUR', 'USD', 'XOF')),
  payment_method text not null default 'card' check (payment_method in ('card', 'paypal', 'apple', 'google')),
  provider text not null default 'sandbox' check (provider in ('sandbox', 'stripe', 'paypal')),
  provider_reference text,
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz not null default (now() + interval '30 days'),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subscriptions_user_work_idx on public.subscriptions (user_id, work_id, status);
create index subscriptions_work_idx on public.subscriptions (work_id);

alter table public.subscriptions enable row level security;
revoke all on public.subscriptions from public, anon, authenticated;
grant select on public.subscriptions to authenticated;

create policy "subscriptions_select_own_or_creator_or_admin"
  on public.subscriptions for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.owns_work(work_id))
    or (select private.is_platform_admin())
  );

-- Propagation automatique des révisions tarifaires sur les abonnés actifs
create or replace function private.propagate_subscription_price_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.next_model = 'subscription' then
    if new.next_price_cents < new.previous_price_cents or new.subscriber_policy = 'immediate-drop' then
      -- Baisse de tarif : appliquée dès le prochain cycle
      update public.subscriptions
      set
        price_cents = new.next_price_cents,
        locked_price_cents = least(locked_price_cents, new.next_price_cents),
        pending_price_cents = null,
        pending_price_effective_at = null,
        updated_at = now()
      where work_id = new.work_id and status = 'active';
    elsif new.subscriber_policy = 'notice-30d' and new.next_price_cents > new.previous_price_cents then
      -- Hausse avec préavis 30 jours avant renouvellement
      update public.subscriptions
      set
        pending_price_cents = new.next_price_cents,
        pending_price_effective_at = now() + interval '30 days',
        updated_at = now()
      where work_id = new.work_id and status = 'active';
    end if;
    -- Si subscriber_policy = 'grandfather-existing', locked_price_cents reste inchangé !
  end if;
  return new;
end;
$$;
revoke all on function private.propagate_subscription_price_revision() from public, anon, authenticated;

create trigger trg_price_revisions_propagate_subs
  after insert on public.price_revisions
  for each row execute function private.propagate_subscription_price_revision();

-- ----------------------------------------------------------------------------
-- 8. BIBLIOTHÈQUE SYNCHRONISÉE (favoris, suivis créateurs, progression lecture)
-- ----------------------------------------------------------------------------
create table public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  work_id uuid not null references public.works(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, work_id)
);
create index favorites_work_idx on public.favorites (work_id);
alter table public.favorites enable row level security;
revoke all on public.favorites from public, anon, authenticated;
grant select, insert, delete on public.favorites to authenticated;

create policy "favorites_select_own"
  on public.favorites for select to authenticated
  using (user_id = (select auth.uid()));
create policy "favorites_insert_own"
  on public.favorites for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "favorites_delete_own"
  on public.favorites for delete to authenticated
  using (user_id = (select auth.uid()));

create table public.creator_follows (
  user_id uuid not null references public.profiles(id) on delete cascade,
  creator_id uuid not null references public.creators(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, creator_id)
);
create index creator_follows_creator_idx on public.creator_follows (creator_id);
alter table public.creator_follows enable row level security;
revoke all on public.creator_follows from public, anon, authenticated;
grant select, insert, delete on public.creator_follows to authenticated;

create policy "creator_follows_select_own"
  on public.creator_follows for select to authenticated
  using (user_id = (select auth.uid()));
create policy "creator_follows_insert_own"
  on public.creator_follows for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "creator_follows_delete_own"
  on public.creator_follows for delete to authenticated
  using (user_id = (select auth.uid()));

create table public.reading_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  work_id uuid not null references public.works(id) on delete cascade,
  chapter_number integer not null default 1 check (chapter_number > 0),
  page_number integer not null default 1 check (page_number > 0),
  total_pages integer not null default 1 check (total_pages > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, work_id)
);
create index reading_progress_work_idx on public.reading_progress (work_id);
alter table public.reading_progress enable row level security;
revoke all on public.reading_progress from public, anon, authenticated;
grant select, insert, update, delete on public.reading_progress to authenticated;

create policy "reading_progress_select_own"
  on public.reading_progress for select to authenticated
  using (user_id = (select auth.uid()));
create policy "reading_progress_insert_own"
  on public.reading_progress for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "reading_progress_update_own"
  on public.reading_progress for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "reading_progress_delete_own"
  on public.reading_progress for delete to authenticated
  using (user_id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- 9. RATE LIMIT SERVER-SIDE (appelé uniquement par Edge Functions service_role)
-- ----------------------------------------------------------------------------
create or replace function private.consume_edge_rate_limit(
  p_key_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_count integer;
begin
  if p_key_hash is null or length(p_key_hash) <> 64
    or p_limit < 1 or p_limit > 10000
    or p_window_seconds < 1 or p_window_seconds > 3600 then
    return false;
  end if;

  insert into private.edge_rate_limits as limits (key_hash, window_started_at, request_count)
  values (p_key_hash, v_now, 1)
  on conflict (key_hash) do update
  set window_started_at = case
        when limits.window_started_at <= v_now - make_interval(secs => p_window_seconds) then v_now
        else limits.window_started_at
      end,
      request_count = case
        when limits.window_started_at <= v_now - make_interval(secs => p_window_seconds) then 1
        else limits.request_count + 1
      end
  returning request_count into v_count;

  if v_count = 1 then
    delete from private.edge_rate_limits
    where window_started_at < v_now - interval '1 day';
  end if;

  return v_count <= p_limit;
end;
$$;
revoke all on function private.consume_edge_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function private.consume_edge_rate_limit(text, integer, integer) to service_role;

-- ----------------------------------------------------------------------------
-- 10. STORAGE BUCKETS & POLITIQUES RLS (work-pages PRIVÉ par défaut)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('work-covers', 'work-covers', true, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('work-pages', 'work-pages', false, 15728640, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Couvertures publiques (lecture publique, écriture/upsert strictement dans son dossier <uid>/...)
create policy "work_covers_public_read"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'work-covers');

create policy "work_covers_owner_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'work-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "work_covers_owner_update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'work-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'work-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "work_covers_owner_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'work-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Avatars publics
create policy "avatars_public_read"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars');

create policy "avatars_owner_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars_owner_update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars_owner_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Planches privées (work-pages) : AUCUN accès anonyme ni lecteur tiers ;
-- seul le créateur propriétaire (dossier <uid>/...) ou un admin peut gérer/prévisualiser ses fichiers.
-- Les lecteurs reçoivent des URL signées courtes via l'Edge Function get-chapter-pages.
create policy "work_pages_no_anon_read"
  on storage.objects for select to anon
  using (bucket_id = 'work-pages' and false);

create policy "work_pages_owner_or_admin_read"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'work-pages'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_platform_admin())
    )
  );

create policy "work_pages_owner_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'work-pages'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "work_pages_owner_update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'work-pages'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'work-pages'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "work_pages_owner_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'work-pages'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
