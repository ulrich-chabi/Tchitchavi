-- Précommandes simulées de brouillons : informations publiques limitées,
-- aucune page lisible avant la publication, puis ajout à la bibliothèque.
alter table public.works add column preorder_enabled boolean not null default false;
alter table public.works add constraint works_preorder_configuration_check
  check (not preorder_enabled or (status = 'draft' and not is_demo and price > 0));

drop policy "works_read_published" on public.works;
create policy "works_read_published"
  on public.works for select to anon, authenticated
  using (
    status = 'published'
    or (status = 'draft' and preorder_enabled)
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

drop policy "work_prices_read_public_work" on public.work_prices;
create policy "work_prices_read_public_work" on public.work_prices for select to anon, authenticated
  using (
    exists (select 1 from public.works w where w.id = work_id and (w.status = 'published' or (w.status = 'draft' and w.preorder_enabled)))
    or (select public.is_platform_admin())
  );

alter table public.preorders add column provider text not null default 'simulated';
alter table public.preorders add column provider_reference text;
alter table public.preorders add column creator_net numeric(14,2);
create unique index preorders_provider_reference_unique
  on public.preorders (provider, provider_reference) where provider_reference is not null;

create or replace function public.start_simulated_preorder(p_user_id uuid, p_work_id uuid, p_currency text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_work public.works%rowtype;
  v_amount integer;
  v_preorder_id uuid;
begin
  if p_user_id is null or p_work_id is null or p_currency not in ('XOF', 'NGN', 'KES', 'EUR', 'USD') then
    raise exception 'invalid_preorder';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_work_id::text, 0));

  select * into v_work from public.works w where w.id = p_work_id for update;
  if not found or v_work.status <> 'draft' or not v_work.preorder_enabled then
    raise exception 'preorder_unavailable';
  end if;
  if exists (select 1 from public.creators c where c.id = v_work.creator_id and c.profile_id = p_user_id) then
    raise exception 'self_preorder_not_allowed';
  end if;

  select id into v_preorder_id from public.preorders where user_id = p_user_id and work_id = p_work_id;
  if found then
    return jsonb_build_object('preorder_id', v_preorder_id, 'status', 'paid', 'already_reserved', true);
  end if;

  select wp.amount into v_amount from public.work_prices wp
  where wp.work_id = p_work_id and wp.currency = p_currency;
  if not found and p_currency = 'XOF' then v_amount := v_work.price; end if;
  if v_amount is null or v_amount <= 0 then raise exception 'price_unavailable'; end if;

  insert into public.preorders (user_id, work_id, status, amount, currency, provider, is_demo)
  values (p_user_id, p_work_id, 'paid', v_amount, p_currency, 'simulated', false)
  returning id into v_preorder_id;
  update public.preorders set provider_reference = 'simulation-preorder:' || v_preorder_id::text
    where id = v_preorder_id;

  return jsonb_build_object('preorder_id', v_preorder_id, 'status', 'paid', 'amount', v_amount,
    'currency', p_currency, 'already_reserved', false,
    'simulation_notice', 'Précommande simulée : aucun paiement réel n’a été effectué.');
end;
$$;

revoke all on function public.start_simulated_preorder(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.start_simulated_preorder(uuid, uuid, text) to service_role;

create or replace function public.fulfill_preorders_after_publication()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_preorder public.preorders%rowtype;
  v_purchase_id uuid;
  v_commission_rate numeric;
  v_creator_net numeric;
begin
  if old.status = 'published' then return new; end if;
  if new.status = 'archived' then
    update public.preorders set status = 'cancelled' where work_id = new.id and status = 'paid';
    return new;
  end if;
  if new.status <> 'published' then return new; end if;

  select case when jsonb_typeof(setting_value) = 'number' then (setting_value #>> '{}')::numeric else 25 end
    into v_commission_rate from public.platform_settings where setting_key = 'commission_rate_percent';
  v_commission_rate := coalesce(v_commission_rate, 25);

  for v_preorder in select * from public.preorders where work_id = new.id and status = 'paid' for update loop
    select id into v_purchase_id from public.purchases
      where user_id = v_preorder.user_id and work_id = new.id and chapter_id is null and status = 'paid' limit 1;
    if not found then
      v_creator_net := v_preorder.amount - round(v_preorder.amount * v_commission_rate / 100, 2);
      insert into public.purchases (user_id, work_id, status, amount, currency, provider, provider_reference, is_demo, paid_at)
      values (v_preorder.user_id, new.id, 'paid', v_preorder.amount, v_preorder.currency, 'simulated',
        'simulation-preorder:' || v_preorder.id::text, false, clock_timestamp()) returning id into v_purchase_id;

      if new.creator_id is not null then
        insert into public.creator_wallets as wallet (creator_id, currency, available_balance, pending_balance, lifetime_earnings, is_demo, updated_at)
        values (new.creator_id, v_preorder.currency, 0, v_creator_net, v_creator_net, false, clock_timestamp())
        on conflict (creator_id, currency) do update set
          pending_balance = wallet.pending_balance + excluded.pending_balance,
          lifetime_earnings = wallet.lifetime_earnings + excluded.lifetime_earnings,
          updated_at = excluded.updated_at;
      end if;
    end if;

    insert into public.library_entries (user_id, work_id, purchase_id, is_demo)
      values (v_preorder.user_id, new.id, v_purchase_id, false) on conflict (user_id, work_id) do nothing;
    update public.preorders set status = 'fulfilled', creator_net = coalesce(v_creator_net, 0) where id = v_preorder.id;
  end loop;
  return new;
end;
$$;

revoke all on function public.fulfill_preorders_after_publication() from public, anon, authenticated;

create trigger fulfill_preorders_after_publication_trigger
  after update of status on public.works for each row execute function public.fulfill_preorders_after_publication();
