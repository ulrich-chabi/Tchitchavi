-- ============================================================================
-- AFROCOMICS N3 v5.2 — Outils Ads Créateurs (Pixels Meta/TikTok, Packs Série, Codes Promo)
-- ============================================================================

-- 1. Pixels publicitaires créateur (validation stricte regex contre toute injection)
alter table public.creators
  add column if not exists meta_pixel_id text not null default ''
    check (meta_pixel_id = '' or meta_pixel_id ~ '^[0-9]{10,20}$'),
  add column if not exists tiktok_pixel_id text not null default ''
    check (tiktok_pixel_id = '' or tiktok_pixel_id ~ '^[A-Za-z0-9]{10,30}$');

-- 2. Pack Intégral de série (Bundle de tous les chapitres publiés)
alter table public.works
  add column if not exists bundle_enabled boolean not null default false,
  add column if not exists bundle_price_amount integer not null default 0 check (bundle_price_amount >= 0),
  add column if not exists bundle_price_currency text not null default 'XOF'
    check (bundle_price_currency in ('XOF', 'EUR', 'USD'));

alter table public.works
  drop constraint if exists works_bundle_price_required;

alter table public.works
  add constraint works_bundle_price_required
  check (not bundle_enabled or bundle_price_amount > 0);

-- 3. Codes promo créateur (table strictement privée au créateur propriétaire + admin ;
--    les acheteurs valident un code via Edge Function rate-limitée sans pouvoir lister la table)
create table if not exists public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creators(id) on delete cascade,
  work_id uuid references public.works(id) on delete cascade,
  code text not null check (code ~ '^[A-Z0-9_-]{3,24}$'),
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  discount_currency text not null default 'XOF' check (discount_currency in ('XOF', 'EUR', 'USD')),
  max_uses integer check (max_uses is null or max_uses > 0),
  uses_count integer not null default 0 check (uses_count >= 0),
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint promo_codes_percent_range check (discount_type <> 'percent' or discount_value between 5 and 90),
  constraint promo_codes_creator_code_uniq unique (creator_id, code)
);

create index if not exists promo_codes_creator_idx
  on public.promo_codes (creator_id, created_at desc);

create index if not exists promo_codes_work_idx
  on public.promo_codes (work_id)
  where work_id is not null;

alter table public.promo_codes enable row level security;
revoke all on public.promo_codes from public, anon, authenticated;
grant select, insert, update, delete on public.promo_codes to authenticated;

drop policy if exists "promo_codes_select_owner_or_admin" on public.promo_codes;
create policy "promo_codes_select_owner_or_admin"
  on public.promo_codes for select to authenticated
  using (
    (select private.owns_creator(creator_id))
    or (select private.is_platform_admin())
  );

drop policy if exists "promo_codes_insert_owner" on public.promo_codes;
create policy "promo_codes_insert_owner"
  on public.promo_codes for insert to authenticated
  with check (
    (select private.owns_creator(creator_id))
    and (work_id is null or (select private.owns_work(work_id)))
  );

drop policy if exists "promo_codes_update_owner_or_admin" on public.promo_codes;
create policy "promo_codes_update_owner_or_admin"
  on public.promo_codes for update to authenticated
  using (
    (select private.owns_creator(creator_id))
    or (select private.is_platform_admin())
  )
  with check (
    (
      (select private.owns_creator(creator_id))
      and (work_id is null or (select private.owns_work(work_id)))
    )
    or (select private.is_platform_admin())
  );

drop policy if exists "promo_codes_delete_owner_or_admin" on public.promo_codes;
create policy "promo_codes_delete_owner_or_admin"
  on public.promo_codes for delete to authenticated
  using (
    (select private.owns_creator(creator_id))
    or (select private.is_platform_admin())
  );

-- 4. Traçabilité achat Pack vs Chapitre + code promo utilisé
alter table public.purchases
  add column if not exists purchase_kind text not null default 'chapter'
    check (purchase_kind in ('chapter', 'bundle')),
  add column if not exists promo_code_id uuid references public.promo_codes(id) on delete set null;

create index if not exists purchases_promo_code_idx
  on public.purchases (promo_code_id)
  where promo_code_id is not null;

-- 5. Incrément atomique sécurisé du compteur d'utilisation d'un code promo (service_role uniquement)
create or replace function private.increment_promo_code_use(p_promo_code_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.promo_codes
  set uses_count = uses_count + 1,
      updated_at = now()
  where id = p_promo_code_id;
end;
$$;
revoke all on function private.increment_promo_code_use(uuid) from public, anon, authenticated;
grant execute on function private.increment_promo_code_use(uuid) to service_role;
