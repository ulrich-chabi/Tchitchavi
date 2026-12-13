-- Entités métier complémentaires. Chaque table est protégée par RLS.

create table public.genres (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique,
  name_fr text not null,
  name_en text not null,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.genres enable row level security;
revoke all on public.genres from anon, authenticated;
grant select on public.genres to anon, authenticated;
create policy "genres_read_active" on public.genres for select to anon, authenticated
  using (is_active or (select public.is_platform_admin()));

create table public.work_genres (
  work_id uuid not null references public.works(id) on delete cascade,
  genre_id uuid not null references public.genres(id) on delete restrict,
  is_demo boolean not null default false,
  primary key (work_id, genre_id)
);
alter table public.work_genres enable row level security;
revoke all on public.work_genres from anon, authenticated;
grant select on public.work_genres to anon, authenticated;
create policy "work_genres_read_public_work" on public.work_genres for select to anon, authenticated
  using (
    exists (select 1 from public.works w where w.id = work_id and w.status = 'published')
    or (select public.is_platform_admin())
  );

create table public.work_prices (
  work_id uuid not null references public.works(id) on delete cascade,
  currency text not null check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  amount integer not null check (amount >= 0),
  is_demo boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (work_id, currency)
);
alter table public.work_prices enable row level security;
revoke all on public.work_prices from anon, authenticated;
grant select on public.work_prices to anon, authenticated;
create policy "work_prices_read_public_work" on public.work_prices for select to anon, authenticated
  using (
    exists (select 1 from public.works w where w.id = work_id and w.status = 'published')
    or (select public.is_platform_admin())
  );

create table public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  work_id uuid not null references public.works(id) on delete cascade,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, work_id)
);
alter table public.favorites enable row level security;
revoke all on public.favorites from anon, authenticated;
grant select, insert, delete on public.favorites to authenticated;
create policy "favorites_read_own" on public.favorites for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));
create policy "favorites_insert_own" on public.favorites for insert to authenticated
  with check (
    user_id = (select auth.uid()) and not is_demo
    and exists (select 1 from public.works w where w.id = work_id and w.status = 'published' and not w.is_demo)
  );
create policy "favorites_delete_own" on public.favorites for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));

create table public.creator_follows (
  user_id uuid not null references public.profiles(id) on delete cascade,
  creator_id uuid not null references public.creators(id) on delete cascade,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, creator_id)
);
alter table public.creator_follows enable row level security;
revoke all on public.creator_follows from anon, authenticated;
grant select, insert, delete on public.creator_follows to authenticated;
create policy "creator_follows_read_own" on public.creator_follows for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));
create policy "creator_follows_insert_own" on public.creator_follows for insert to authenticated
  with check (user_id = (select auth.uid()) and not is_demo);
create policy "creator_follows_delete_own" on public.creator_follows for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));

create table public.library_entries (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  work_id uuid not null references public.works(id) on delete restrict,
  purchase_id uuid not null unique references public.purchases(id) on delete cascade,
  is_demo boolean not null default false,
  added_at timestamptz not null default now(),
  unique (user_id, work_id)
);
alter table public.library_entries enable row level security;
revoke all on public.library_entries from anon, authenticated;
grant select on public.library_entries to authenticated;
create policy "library_entries_read_own" on public.library_entries for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));

create table public.shelves (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  is_public boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index shelves_user_idx on public.shelves (user_id, created_at desc);
alter table public.shelves enable row level security;
revoke all on public.shelves from anon, authenticated;
grant select, insert, update, delete on public.shelves to authenticated;
grant select on public.shelves to anon;
create policy "shelves_read_owner_or_public" on public.shelves for select to anon, authenticated
  using (is_public or user_id = (select auth.uid()) or (select public.is_platform_admin()));
create policy "shelves_insert_own" on public.shelves for insert to authenticated
  with check (user_id = (select auth.uid()) and not is_demo);
create policy "shelves_update_own" on public.shelves for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()))
  with check ((user_id = (select auth.uid()) and not is_demo) or (select public.is_platform_admin()));
create policy "shelves_delete_own" on public.shelves for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));

create table public.shelf_items (
  shelf_id uuid not null references public.shelves(id) on delete cascade,
  work_id uuid not null references public.works(id) on delete cascade,
  position integer not null default 0,
  is_demo boolean not null default false,
  added_at timestamptz not null default now(),
  primary key (shelf_id, work_id)
);
alter table public.shelf_items enable row level security;
revoke all on public.shelf_items from anon, authenticated;
grant select, insert, update, delete on public.shelf_items to authenticated;
grant select on public.shelf_items to anon;
create policy "shelf_items_read_owner_or_public" on public.shelf_items for select to anon, authenticated
  using (
    exists (select 1 from public.shelves s where s.id = shelf_id and (s.is_public or s.user_id = (select auth.uid())))
    or (select public.is_platform_admin())
  );
create policy "shelf_items_insert_own" on public.shelf_items for insert to authenticated
  with check (
    not is_demo and exists (
      select 1 from public.shelves s where s.id = shelf_id and s.user_id = (select auth.uid())
    )
  );
create policy "shelf_items_update_own" on public.shelf_items for update to authenticated
  using (exists (select 1 from public.shelves s where s.id = shelf_id and s.user_id = (select auth.uid())))
  with check (not is_demo and exists (select 1 from public.shelves s where s.id = shelf_id and s.user_id = (select auth.uid())));
create policy "shelf_items_delete_own" on public.shelf_items for delete to authenticated
  using (exists (select 1 from public.shelves s where s.id = shelf_id and s.user_id = (select auth.uid())) or (select public.is_platform_admin()));

create table public.reading_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  work_id uuid not null references public.works(id) on delete cascade,
  chapter_id uuid references public.work_chapters(id) on delete set null,
  page_number integer not null default 1 check (page_number > 0),
  progress_percent numeric(5,2) not null default 0 check (progress_percent between 0 and 100),
  is_demo boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, work_id)
);
alter table public.reading_progress enable row level security;
revoke all on public.reading_progress from anon, authenticated;
grant select, insert, update, delete on public.reading_progress to authenticated;
create policy "reading_progress_read_own" on public.reading_progress for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));
create policy "reading_progress_insert_own" on public.reading_progress for insert to authenticated
  with check (user_id = (select auth.uid()) and not is_demo);
create policy "reading_progress_update_own" on public.reading_progress for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and not is_demo);
create policy "reading_progress_delete_own" on public.reading_progress for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));

create table public.reviews (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  work_id uuid not null references public.works(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null default '' check (length(body) <= 4000),
  status text not null default 'visible' check (status in ('visible', 'hidden', 'removed')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, work_id)
);
alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;
grant select on public.reviews to anon, authenticated;
grant insert, update, delete on public.reviews to authenticated;
create policy "reviews_read_visible" on public.reviews for select to anon, authenticated
  using ((status = 'visible' and exists (select 1 from public.works w where w.id = work_id and w.status = 'published')) or user_id = (select auth.uid()) or (select public.is_platform_admin()));
create policy "reviews_insert_verified_reader" on public.reviews for insert to authenticated
  with check (
    user_id = (select auth.uid()) and not is_demo
    and exists (select 1 from public.works w where w.id = work_id and w.status = 'published' and not w.is_demo)
    and exists (select 1 from public.purchases p where p.user_id = (select auth.uid()) and p.work_id = work_id and p.status = 'paid')
  );
create policy "reviews_update_own" on public.reviews for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()))
  with check ((user_id = (select auth.uid()) and not is_demo) or (select public.is_platform_admin()));
create policy "reviews_delete_own" on public.reviews for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));

create table public.comments (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  work_id uuid not null references public.works(id) on delete cascade,
  chapter_id uuid references public.work_chapters(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null check (length(body) between 1 and 4000),
  status text not null default 'visible' check (status in ('visible', 'hidden', 'removed')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index comments_work_created_idx on public.comments (work_id, created_at desc);
alter table public.comments enable row level security;
revoke all on public.comments from anon, authenticated;
grant select on public.comments to anon, authenticated;
grant insert, update, delete on public.comments to authenticated;
create policy "comments_read_visible" on public.comments for select to anon, authenticated
  using ((status = 'visible' and exists (select 1 from public.works w where w.id = work_id and w.status = 'published')) or user_id = (select auth.uid()) or (select public.is_platform_admin()));
create policy "comments_insert_own" on public.comments for insert to authenticated
  with check (
    user_id = (select auth.uid()) and not is_demo
    and exists (select 1 from public.works w where w.id = work_id and w.status = 'published' and not w.is_demo)
  );
create policy "comments_update_own" on public.comments for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()))
  with check ((user_id = (select auth.uid()) and not is_demo) or (select public.is_platform_admin()));
create policy "comments_delete_own" on public.comments for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));

create table public.pass_subscriptions (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  plan text not null,
  status text not null default 'pending' check (status in ('pending', 'active', 'paused', 'cancelled', 'expired')),
  currency text not null check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  amount integer not null check (amount >= 0),
  provider text not null default 'simulated',
  provider_reference text,
  period_start timestamptz,
  period_end timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.pass_subscriptions enable row level security;
revoke all on public.pass_subscriptions from anon, authenticated;
grant select on public.pass_subscriptions to authenticated;
create policy "pass_subscriptions_read_own" on public.pass_subscriptions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));

create table public.preorders (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  work_id uuid not null references public.works(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'paid', 'fulfilled', 'cancelled', 'refunded')),
  amount integer not null check (amount >= 0),
  currency text not null check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, work_id)
);
alter table public.preorders enable row level security;
revoke all on public.preorders from anon, authenticated;
grant select on public.preorders to authenticated;
create policy "preorders_read_own" on public.preorders for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));

create table public.creator_tips (
  id uuid primary key default extensions.gen_random_uuid(),
  supporter_id uuid not null references public.profiles(id) on delete restrict,
  creator_id uuid not null references public.creators(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'paid', 'refunded', 'failed')),
  amount integer not null check (amount > 0),
  currency text not null check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  provider text not null default 'simulated',
  provider_reference text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.creator_tips enable row level security;
revoke all on public.creator_tips from anon, authenticated;
grant select on public.creator_tips to authenticated;
create policy "creator_tips_read_participant" on public.creator_tips for select to authenticated
  using (
    supporter_id = (select auth.uid())
    or exists (select 1 from public.creators c where c.id = creator_id and c.profile_id = (select auth.uid()))
    or (select public.is_platform_admin())
  );

create table public.bundles (
  id uuid primary key default extensions.gen_random_uuid(),
  creator_id uuid references public.creators(id) on delete restrict,
  title text not null check (length(title) between 1 and 160),
  description text not null default '',
  price integer not null check (price >= 0),
  currency text not null check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  is_demo boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.bundles enable row level security;
revoke all on public.bundles from anon, authenticated;
grant select on public.bundles to anon, authenticated;
grant insert, update, delete on public.bundles to authenticated;
create policy "bundles_read_published" on public.bundles for select to anon, authenticated
  using (
    status = 'published'
    or exists (select 1 from public.creators c where c.id = creator_id and c.profile_id = (select auth.uid()))
    or (select public.is_platform_admin())
  );
create policy "bundles_insert_creator_owned" on public.bundles for insert to authenticated
  with check (not is_demo and creator_id is not null and exists (select 1 from public.creators c where c.id = creator_id and c.profile_id = (select auth.uid())));
create policy "bundles_update_creator_owned" on public.bundles for update to authenticated
  using (exists (select 1 from public.creators c where c.id = creator_id and c.profile_id = (select auth.uid())) or (select public.is_platform_admin()))
  with check ((not is_demo and exists (select 1 from public.creators c where c.id = creator_id and c.profile_id = (select auth.uid()))) or (select public.is_platform_admin()));
create policy "bundles_delete_creator_owned" on public.bundles for delete to authenticated
  using (exists (select 1 from public.creators c where c.id = creator_id and c.profile_id = (select auth.uid())) or (select public.is_platform_admin()));

create table public.bundle_items (
  bundle_id uuid not null references public.bundles(id) on delete cascade,
  work_id uuid not null references public.works(id) on delete restrict,
  is_demo boolean not null default false,
  primary key (bundle_id, work_id)
);
alter table public.bundle_items enable row level security;
revoke all on public.bundle_items from anon, authenticated;
grant select on public.bundle_items to anon, authenticated;
grant insert, delete on public.bundle_items to authenticated;
create policy "bundle_items_read_public_bundle" on public.bundle_items for select to anon, authenticated
  using (exists (select 1 from public.bundles b where b.id = bundle_id and b.status = 'published') or (select public.is_platform_admin()));
create policy "bundle_items_insert_bundle_owner" on public.bundle_items for insert to authenticated
  with check (not is_demo and exists (select 1 from public.bundles b join public.creators c on c.id = b.creator_id where b.id = bundle_id and c.profile_id = (select auth.uid())));
create policy "bundle_items_delete_bundle_owner" on public.bundle_items for delete to authenticated
  using (exists (select 1 from public.bundles b join public.creators c on c.id = b.creator_id where b.id = bundle_id and c.profile_id = (select auth.uid())) or (select public.is_platform_admin()));

create table public.creator_wallets (
  creator_id uuid not null references public.creators(id) on delete restrict,
  currency text not null check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  available_balance numeric(14,2) not null default 0 check (available_balance >= 0),
  pending_balance numeric(14,2) not null default 0 check (pending_balance >= 0),
  lifetime_earnings numeric(14,2) not null default 0 check (lifetime_earnings >= 0),
  is_demo boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (creator_id, currency)
);
alter table public.creator_wallets enable row level security;
revoke all on public.creator_wallets from anon, authenticated;
grant select on public.creator_wallets to authenticated;
create policy "creator_wallets_read_owner" on public.creator_wallets for select to authenticated
  using (exists (select 1 from public.creators c where c.id = creator_id and c.profile_id = (select auth.uid())) or (select public.is_platform_admin()));

create table public.withdrawal_requests (
  id uuid primary key default extensions.gen_random_uuid(),
  creator_id uuid not null references public.creators(id) on delete restrict,
  amount numeric(14,2) not null check (amount > 0),
  currency text not null check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  payout_method text not null check (payout_method in ('mobile_money', 'bank_transfer')),
  payout_details jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'paid', 'rejected')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
alter table public.withdrawal_requests enable row level security;
revoke all on public.withdrawal_requests from anon, authenticated;
grant select, insert on public.withdrawal_requests to authenticated;
create policy "withdrawals_read_owner" on public.withdrawal_requests for select to authenticated
  using (exists (select 1 from public.creators c where c.id = creator_id and c.profile_id = (select auth.uid())) or (select public.is_platform_admin()));
create policy "withdrawals_insert_owner" on public.withdrawal_requests for insert to authenticated
  with check (not is_demo and status = 'pending' and exists (select 1 from public.creators c where c.id = creator_id and c.profile_id = (select auth.uid())));

create table public.authorized_devices (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  device_fingerprint_hash text not null,
  label text not null default '',
  last_seen_at timestamptz not null default now(),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, device_fingerprint_hash)
);
alter table public.authorized_devices enable row level security;
revoke all on public.authorized_devices from anon, authenticated;
grant select on public.authorized_devices to authenticated;
create policy "authorized_devices_read_own" on public.authorized_devices for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));

create table public.translations (
  id uuid primary key default extensions.gen_random_uuid(),
  work_id uuid not null references public.works(id) on delete cascade,
  chapter_id uuid references public.work_chapters(id) on delete cascade,
  source_language text not null check (source_language in ('fr', 'en')),
  target_language text not null check (target_language in ('fr', 'en') and target_language <> source_language),
  content jsonb not null,
  status text not null default 'automatic' check (status in ('automatic', 'validated', 'rejected')),
  reviewer_id uuid references public.profiles(id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.translations enable row level security;
revoke all on public.translations from anon, authenticated;
grant select on public.translations to anon, authenticated;
create policy "translations_read_public_validated" on public.translations for select to anon, authenticated
  using (
    (status = 'validated' and exists (select 1 from public.works w where w.id = work_id and w.status = 'published'))
    or exists (select 1 from public.creators c where c.id = (select creator_id from public.works where id = work_id) and c.profile_id = (select auth.uid()))
    or (select public.is_platform_admin())
  );

create table public.reports (
  id uuid primary key default extensions.gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete restrict,
  work_id uuid references public.works(id) on delete set null,
  comment_id uuid references public.comments(id) on delete set null,
  reason text not null check (reason in ('copyright', 'safety', 'spam', 'other')),
  details text not null default '' check (length(details) <= 4000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;
grant select, insert on public.reports to authenticated;
create policy "reports_read_own_or_admin" on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_platform_admin()));
create policy "reports_insert_own" on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and not is_demo and status = 'open');

create table public.platform_settings (
  setting_key text primary key,
  setting_value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);
alter table public.platform_settings enable row level security;
revoke all on public.platform_settings from anon, authenticated;
grant select on public.platform_settings to anon, authenticated;
grant insert, update, delete on public.platform_settings to authenticated;
create policy "platform_settings_read_public" on public.platform_settings for select to anon, authenticated
  using (is_public or (select public.is_platform_admin()));
create policy "platform_settings_admin_insert" on public.platform_settings for insert to authenticated
  with check ((select public.is_platform_admin()) and updated_by = (select auth.uid()));
create policy "platform_settings_admin_update" on public.platform_settings for update to authenticated
  using ((select public.is_platform_admin()))
  with check ((select public.is_platform_admin()) and updated_by = (select auth.uid()));
create policy "platform_settings_admin_delete" on public.platform_settings for delete to authenticated
  using ((select public.is_platform_admin()));

insert into public.platform_settings (setting_key, setting_value, is_public)
values ('commission_rate_percent', '25'::jsonb, true)
on conflict (setting_key) do nothing;

-- Compteur interne de débit; aucun rôle client ne peut lire ou modifier ses clés.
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

create or replace function public.consume_preview_rate_limit(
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

revoke all on function public.consume_preview_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_preview_rate_limit(text, integer, integer) to service_role;
