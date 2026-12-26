-- ============================================================================
-- AFROCOMICS N2 v3.1 — Pivot Modèle « Chariow Chapitre par Chapitre »
-- Chaque chapitre fixe librement son prix (Gratuit ou XOF/EUR/USD sans plafond),
-- dispose de sa page de vente partageable (Ads), d'une option aperçu gratuit
-- (0 à 5 premières planches) et d'achats individuels par chapitre.
-- ============================================================================

-- 1. Enrichir public.work_chapters avec tarification & vente par chapitre
alter table public.work_chapters
  add column if not exists price_amount integer not null default 0 check (price_amount >= 0),
  add column if not exists price_currency text not null default 'XOF' check (price_currency in ('XOF', 'EUR', 'USD')),
  add column if not exists free_preview_pages integer not null default 0 check (free_preview_pages between 0 and 5),
  add column if not exists summary text not null default '' check (length(summary) <= 600);

-- Synchroniser automatiquement is_free avec price_amount = 0
create or replace function private.sync_chapter_pricing_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.price_amount <= 0 then
    new.price_amount := 0;
    new.is_free := true;
    new.free_preview_pages := 0;
  else
    new.is_free := false;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.sync_chapter_pricing_fields() from public, anon, authenticated;

drop trigger if exists trg_work_chapters_sync_pricing on public.work_chapters;
create trigger trg_work_chapters_sync_pricing
  before insert or update on public.work_chapters
  for each row execute function private.sync_chapter_pricing_fields();

-- 2. Achats individuels par chapitre (chapter_id dans public.purchases)
alter table public.purchases
  add column if not exists chapter_id uuid references public.work_chapters(id) on delete restrict;

create index if not exists purchases_user_chapter_idx
  on public.purchases (user_id, chapter_id, status);

create index if not exists purchases_chapter_idx
  on public.purchases (chapter_id);

-- 3. Historique des révisions tarifaires au niveau chapitre (inflation / promos)
alter table public.price_revisions
  add column if not exists chapter_id uuid references public.work_chapters(id) on delete cascade,
  add column if not exists previous_currency text not null default 'XOF' check (previous_currency in ('XOF', 'EUR', 'USD')),
  add column if not exists next_currency text not null default 'XOF' check (next_currency in ('XOF', 'EUR', 'USD'));

create index if not exists price_revisions_chapter_idx
  on public.price_revisions (chapter_id, created_at desc);

-- 4. Mettre à jour le catalogue démo synthétique (is_demo = true) en vente par chapitre (F CFA)
-- - Œuvres gratuites (Sable et lumière, Chroniques du gombo) : tous chapitres gratuits (0 F CFA)
-- - Les Jardins de Niani : Ch. 1 gratuit d'appel, Ch. 2 à 1 500 F CFA (aperçu 2 planches), Ch. 3 à 2 000 F CFA
-- - Le Tambour des étoiles : Ch. 1 payant MVP dès la sortie à 1 700 F CFA (aperçu 2 planches), Ch. 2 à 2 000 F CFA, Ch. 3 à 2 000 F CFA
-- - Autres œuvres payantes : Ch. 1 gratuit d'appel ou 1 000 F CFA, suites à 1 500–2 500 F CFA
update public.work_chapters wc
set
  price_amount = case
    when w.pricing_model = 'free' then 0
    when w.slug = 'le-tambour-des-etoiles' and wc.chapter_number = 1 then 1700
    when w.slug = 'le-tambour-des-etoiles' and wc.chapter_number >= 2 then 2000
    when w.slug = 'la-gardienne-du-marche' and wc.chapter_number = 1 then 1000
    when w.slug = 'la-gardienne-du-marche' and wc.chapter_number >= 2 then 2000
    when wc.chapter_number = 1 then 0
    when wc.chapter_number = 2 then 1500
    else 2000
  end,
  price_currency = 'XOF',
  free_preview_pages = case
    when w.pricing_model = 'free' then 0
    when w.slug in ('le-tambour-des-etoiles', 'la-gardienne-du-marche') and wc.chapter_number = 1 then 2
    when wc.chapter_number >= 2 then 2
    else 0
  end,
  summary = case
    when wc.chapter_number = 1 then 'Premier épisode de la série : plongez dans l’univers et découvrez les origines du récit.'
    when wc.chapter_number = 2 then 'La suite directe de l’intrigue : de nouveaux enjeux bouleversent le parcours des héros.'
    else 'Un nouvel épisode décisif dans la continuité de la série.'
  end
from public.works w
where wc.work_id = w.id
  and wc.is_demo = true;

-- Mettre à jour les œuvres démo (pricing_model = 'purchase' ou 'free', prix plancher indicatif)
update public.works w
set
  pricing_model = case
    when exists (select 1 from public.work_chapters wc where wc.work_id = w.id and wc.price_amount > 0) then 'purchase'
    else 'free'
  end,
  price_cents = coalesce(
    (select min(wc.price_amount) from public.work_chapters wc where wc.work_id = w.id and wc.price_amount > 0),
    0
  )
where w.is_demo = true;
