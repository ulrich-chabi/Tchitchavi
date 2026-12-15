-- Prix par chapitre et achats simulés limités au chapitre acheté.
create table public.chapter_prices (
  chapter_id uuid not null references public.work_chapters(id) on delete cascade,
  currency text not null check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  amount integer not null check (amount > 0),
  is_demo boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (chapter_id, currency)
);
alter table public.chapter_prices enable row level security;
revoke all on public.chapter_prices from anon, authenticated;
grant select, insert, update, delete on public.chapter_prices to authenticated;
grant select on public.chapter_prices to anon;

create policy "chapter_prices_read_public_chapter" on public.chapter_prices for select to anon, authenticated
  using (
    exists (
      select 1 from public.work_chapters ch join public.works w on w.id = ch.work_id
      where ch.id = chapter_id and ch.status = 'published' and w.status = 'published' and not ch.is_free_preview
    )
    or exists (
      select 1 from public.work_chapters ch join public.works w on w.id = ch.work_id
      join public.creators c on c.id = w.creator_id
      where ch.id = chapter_id and c.profile_id = (select auth.uid())
    )
    or (select public.is_platform_admin())
  );
create policy "chapter_prices_insert_creator_owned" on public.chapter_prices for insert to authenticated
  with check (not is_demo and exists (
    select 1 from public.work_chapters ch join public.works w on w.id = ch.work_id
    join public.creators c on c.id = w.creator_id
    where ch.id = chapter_id and c.profile_id = (select auth.uid()) and not w.is_demo and not ch.is_demo
  ));
create policy "chapter_prices_update_creator_owned" on public.chapter_prices for update to authenticated
  using (exists (
    select 1 from public.work_chapters ch join public.works w on w.id = ch.work_id
    join public.creators c on c.id = w.creator_id
    where ch.id = chapter_id and c.profile_id = (select auth.uid()) and not w.is_demo and not ch.is_demo
  )) with check (not is_demo and exists (
    select 1 from public.work_chapters ch join public.works w on w.id = ch.work_id
    join public.creators c on c.id = w.creator_id
    where ch.id = chapter_id and c.profile_id = (select auth.uid()) and not w.is_demo and not ch.is_demo
  ));
create policy "chapter_prices_delete_creator_owned" on public.chapter_prices for delete to authenticated
  using (exists (
    select 1 from public.work_chapters ch join public.works w on w.id = ch.work_id
    join public.creators c on c.id = w.creator_id
    where ch.id = chapter_id and c.profile_id = (select auth.uid()) and not w.is_demo and not ch.is_demo
  ) or (select public.is_platform_admin()));

create or replace function public.guard_duplicate_full_work_purchase()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.chapter_id is null and new.status = 'paid' and exists (
    select 1 from public.purchases p where p.user_id = new.user_id and p.work_id = new.work_id
      and p.chapter_id is not null and p.status = 'paid'
  ) then
    raise exception 'chapter_purchase_exists';
  end if;
  return new;
end;
$$;
create trigger guard_duplicate_full_work_purchase_before_insert
  before insert on public.purchases for each row execute function public.guard_duplicate_full_work_purchase();
revoke all on function public.guard_duplicate_full_work_purchase() from public, anon, authenticated;

create or replace function public.complete_simulated_chapter_purchase(p_user_id uuid, p_chapter_id uuid, p_currency text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_work public.works%rowtype;
  v_chapter public.work_chapters%rowtype;
  v_work_id uuid;
  v_amount integer;
  v_commission_rate numeric;
  v_commission numeric(14,2);
  v_creator_net numeric(14,2);
  v_purchase_id uuid;
begin
  if p_user_id is null or p_chapter_id is null or p_currency not in ('XOF', 'NGN', 'KES', 'EUR', 'USD') then
    raise exception 'invalid_chapter_checkout';
  end if;
  select work_id into v_work_id from public.work_chapters where id = p_chapter_id and status = 'published';
  if not found then raise exception 'chapter_unavailable'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || v_work_id::text, 0));

  select * into v_chapter from public.work_chapters ch where ch.id = p_chapter_id and ch.status = 'published' for update;
  if not found then raise exception 'chapter_unavailable'; end if;
  select * into v_work from public.works w where w.id = v_chapter.work_id and w.status = 'published' and not w.is_demo;
  if not found then raise exception 'chapter_unavailable'; end if;
  if v_chapter.is_free_preview then raise exception 'chapter_is_free'; end if;
  if exists (select 1 from public.creators c where c.id = v_work.creator_id and c.profile_id = p_user_id) then
    raise exception 'self_purchase_not_allowed';
  end if;

  if exists (select 1 from public.purchases p where p.user_id = p_user_id and p.work_id = v_work.id and p.chapter_id is null and p.status = 'paid') then
    return jsonb_build_object('status', 'paid', 'provider', 'simulated', 'already_owned', true, 'owned_as', 'work');
  end if;
  select p.id into v_purchase_id from public.purchases p
    where p.user_id = p_user_id and p.chapter_id = p_chapter_id and p.status = 'paid' limit 1;
  if found then return jsonb_build_object('purchase_id', v_purchase_id, 'status', 'paid', 'provider', 'simulated', 'already_owned', true, 'owned_as', 'chapter'); end if;

  select cp.amount into v_amount from public.chapter_prices cp where cp.chapter_id = p_chapter_id and cp.currency = p_currency;
  if not found then raise exception 'price_unavailable'; end if;
  select case when jsonb_typeof(setting_value) = 'number' then (setting_value #>> '{}')::numeric else 25 end
    into v_commission_rate from public.platform_settings where setting_key = 'commission_rate_percent';
  v_commission_rate := coalesce(v_commission_rate, 25);
  if v_commission_rate < 0 or v_commission_rate > 100 then raise exception 'invalid_commission'; end if;
  v_commission := round(v_amount * v_commission_rate / 100, 2);
  v_creator_net := v_amount - v_commission;

  insert into public.purchases (user_id, work_id, chapter_id, status, amount, currency, provider, provider_reference, is_demo, paid_at)
  values (p_user_id, v_work.id, p_chapter_id, 'paid', v_amount, p_currency, 'simulated',
    'simulation-chapter:' || p_user_id::text || ':' || p_chapter_id::text, false, clock_timestamp())
  returning id into v_purchase_id;

  if v_work.creator_id is not null then
    insert into public.creator_wallets as wallet (creator_id, currency, available_balance, pending_balance, lifetime_earnings, is_demo, updated_at)
    values (v_work.creator_id, p_currency, 0, v_creator_net, v_creator_net, false, clock_timestamp())
    on conflict (creator_id, currency) do update set
      pending_balance = wallet.pending_balance + excluded.pending_balance,
      lifetime_earnings = wallet.lifetime_earnings + excluded.lifetime_earnings,
      is_demo = false,
      updated_at = excluded.updated_at;
  end if;

  insert into public.library_entries (user_id, work_id, purchase_id, is_demo)
  values (p_user_id, v_work.id, v_purchase_id, false)
  on conflict (user_id, work_id) do nothing;

  return jsonb_build_object('purchase_id', v_purchase_id, 'amount', v_amount, 'currency', p_currency,
    'commission_amount', v_commission, 'creator_net', v_creator_net, 'status', 'paid',
    'provider', 'simulated', 'already_owned', false, 'owned_as', 'chapter');
end;
$$;

revoke all on function public.complete_simulated_chapter_purchase(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.complete_simulated_chapter_purchase(uuid, uuid, text) to service_role;
