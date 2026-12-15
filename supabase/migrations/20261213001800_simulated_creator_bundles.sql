create table public.bundle_purchases (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  bundle_id uuid not null references public.bundles(id) on delete restrict,
  status text not null default 'paid' check (status in ('paid', 'refunded', 'failed')),
  amount integer not null check (amount > 0),
  currency text not null check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  provider text not null default 'simulated',
  provider_reference text not null unique,
  is_demo boolean not null default false,
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, bundle_id)
);
alter table public.bundle_purchases enable row level security;
revoke all on public.bundle_purchases from anon, authenticated;
grant select on public.bundle_purchases to authenticated;
create policy "bundle_purchases_read_own" on public.bundle_purchases for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_platform_admin()));

create or replace function public.guard_creator_bundle_item()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_bundle public.bundles%rowtype;
  v_work public.works%rowtype;
  v_bundle_id uuid;
begin
  if tg_op = 'DELETE' then v_bundle_id := old.bundle_id; else v_bundle_id := new.bundle_id; end if;
  select * into v_bundle from public.bundles where id = v_bundle_id;
  if not found then
    if tg_op = 'DELETE' then return old; end if;
    raise exception 'bundle_unavailable';
  end if;
  if v_bundle.status <> 'draft' then raise exception 'bundle_must_be_draft_to_edit'; end if;
  if tg_op <> 'DELETE' then
    select * into v_work from public.works where id = new.work_id;
    if not found or v_work.creator_id is distinct from v_bundle.creator_id or v_work.status <> 'published' or v_work.is_demo then
      raise exception 'bundle_items_must_be_owners_published_works';
    end if;
    if new.is_demo then raise exception 'demo_bundle_item_forbidden'; end if;
    return new;
  end if;
  return old;
end $$;
revoke all on function public.guard_creator_bundle_item() from public, anon, authenticated;
create trigger guard_creator_bundle_item_before_change
  before insert or update or delete on public.bundle_items
  for each row execute function public.guard_creator_bundle_item();

create or replace function public.validate_creator_bundle()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_count integer;
  v_priced_count integer;
  v_positive_count integer;
  v_total bigint;
begin
  if new.status <> 'published' then return new; end if;
  if new.is_demo or new.creator_id is null then raise exception 'bundle_not_publishable'; end if;
  select count(*), count(coalesce(wp.amount, case when new.currency = 'XOF' then w.price end)),
         count(case when coalesce(wp.amount, case when new.currency = 'XOF' then w.price end) > 0 then 1 end),
         coalesce(sum(coalesce(wp.amount, case when new.currency = 'XOF' then w.price end)), 0)
    into v_count, v_priced_count, v_positive_count, v_total
    from public.bundle_items bi
    join public.works w on w.id = bi.work_id
    left join public.work_prices wp on wp.work_id = w.id and wp.currency = new.currency and not wp.is_demo
   where bi.bundle_id = new.id and not bi.is_demo and w.status = 'published'
     and not w.is_demo and w.creator_id = new.creator_id;
  if v_count < 2 or v_count <> v_priced_count or v_count <> v_positive_count then raise exception 'bundle_requires_two_priced_published_works'; end if;
  if new.price <= 0 or new.price >= v_total then raise exception 'bundle_price_must_be_discounted'; end if;
  return new;
end $$;
revoke all on function public.validate_creator_bundle() from public, anon, authenticated;
create trigger validate_creator_bundle_before_publish
  before insert or update of status, price, currency, creator_id on public.bundles
  for each row execute function public.validate_creator_bundle();

create or replace function public.complete_simulated_bundle_purchase(p_user_id uuid, p_bundle_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_bundle public.bundles%rowtype;
  v_creator_profile uuid;
  v_count integer;
  v_total bigint;
  v_priced integer;
  v_positive integer;
  v_commission_rate numeric;
  v_net numeric(14,2);
  v_share integer;
  v_remaining integer;
  v_index integer := 0;
  v_work record;
  v_bundle_purchase_id uuid;
  v_purchase_id uuid;
  v_paid_at timestamptz := clock_timestamp();
begin
  if p_user_id is null or p_bundle_id is null then raise exception 'invalid_bundle_checkout'; end if;
  select * into v_bundle from public.bundles where id = p_bundle_id for update;
  if not found or v_bundle.status <> 'published' or v_bundle.is_demo then raise exception 'bundle_unavailable'; end if;
  select c.profile_id into v_creator_profile from public.creators c where c.id = v_bundle.creator_id;
  if v_creator_profile = p_user_id then raise exception 'self_purchase_not_allowed'; end if;
  if exists (select 1 from public.bundle_purchases bp where bp.user_id = p_user_id and bp.bundle_id = p_bundle_id and bp.status = 'paid') then
    return jsonb_build_object('status','paid','provider','simulated','already_owned',true,'amount',v_bundle.price,'currency',v_bundle.currency,
      'work_count',(select count(*) from public.bundle_items bi where bi.bundle_id = v_bundle.id and not bi.is_demo));
  end if;

  select count(*), count(coalesce(wp.amount, case when v_bundle.currency = 'XOF' then w.price end)),
         count(case when coalesce(wp.amount, case when v_bundle.currency = 'XOF' then w.price end) > 0 then 1 end),
         coalesce(sum(coalesce(wp.amount, case when v_bundle.currency = 'XOF' then w.price end)),0)
    into v_count, v_priced, v_positive, v_total
    from public.bundle_items bi join public.works w on w.id = bi.work_id
    left join public.work_prices wp on wp.work_id = w.id and wp.currency = v_bundle.currency and not wp.is_demo
   where bi.bundle_id = v_bundle.id and not bi.is_demo and not w.is_demo and w.status = 'published'
     and w.creator_id = v_bundle.creator_id;
  if v_count < 2 or v_count <> v_priced or v_count <> v_positive or v_bundle.price >= v_total then raise exception 'bundle_unavailable'; end if;
  for v_work in
    select w.id from public.bundle_items bi join public.works w on w.id = bi.work_id
     where bi.bundle_id = v_bundle.id and not bi.is_demo and not w.is_demo and w.status = 'published'
       and w.creator_id = v_bundle.creator_id order by w.id
  loop
    perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || v_work.id::text, 0));
  end loop;
  if exists (
    select 1 from public.bundle_items bi join public.purchases p on p.work_id = bi.work_id
     where bi.bundle_id = v_bundle.id and p.user_id = p_user_id and p.status = 'paid'
  ) then raise exception 'bundle_contains_owned_work'; end if;

  select coalesce((setting_value #>> '{}')::numeric,25) into v_commission_rate
    from public.platform_settings where setting_key = 'commission_rate_percent';
  v_commission_rate := coalesce(v_commission_rate,25);
  if v_commission_rate < 0 or v_commission_rate > 100 then raise exception 'invalid_commission_setting'; end if;
  v_net := round(v_bundle.price * (100 - v_commission_rate) / 100, 2);

  insert into public.bundle_purchases (user_id,bundle_id,status,amount,currency,provider,provider_reference,is_demo,paid_at)
    values (p_user_id,v_bundle.id,'paid',v_bundle.price,v_bundle.currency,'simulated',
      'simulation-bundle:' || p_user_id::text || ':' || v_bundle.id::text,false,v_paid_at)
    returning id into v_bundle_purchase_id;
  v_share := floor(v_bundle.price::numeric / v_count)::integer;
  v_remaining := v_bundle.price;
  for v_work in
    select w.id from public.bundle_items bi join public.works w on w.id = bi.work_id
     where bi.bundle_id = v_bundle.id and not bi.is_demo and not w.is_demo and w.status = 'published'
       and w.creator_id = v_bundle.creator_id order by w.id
  loop
    v_index := v_index + 1;
    if v_index = v_count then v_share := v_remaining; else v_remaining := v_remaining - v_share; end if;
    insert into public.purchases (user_id,work_id,status,amount,currency,provider,provider_reference,is_demo,paid_at)
      values (p_user_id,v_work.id,'paid',v_share,v_bundle.currency,'simulated',
        'simulation-bundle-item:' || v_bundle_purchase_id::text || ':' || v_work.id::text,false,v_paid_at)
      returning id into v_purchase_id;
    insert into public.library_entries (user_id,work_id,purchase_id,is_demo)
      values (p_user_id,v_work.id,v_purchase_id,false) on conflict (user_id,work_id) do nothing;
  end loop;
  insert into public.creator_wallets as wallet (creator_id,currency,available_balance,pending_balance,lifetime_earnings,is_demo,updated_at)
    values (v_bundle.creator_id,v_bundle.currency,0,v_net,v_net,false,v_paid_at)
    on conflict (creator_id,currency) do update set
      pending_balance = wallet.pending_balance + excluded.pending_balance,
      lifetime_earnings = wallet.lifetime_earnings + excluded.lifetime_earnings,
      is_demo = false, updated_at = excluded.updated_at;
  return jsonb_build_object('bundle_purchase_id',v_bundle_purchase_id,'amount',v_bundle.price,'currency',v_bundle.currency,
    'creator_net',v_net,'status','paid','provider','simulated','already_owned',false,'work_count',v_count);
end $$;
revoke all on function public.complete_simulated_bundle_purchase(uuid, uuid) from public, anon, authenticated;
grant execute on function public.complete_simulated_bundle_purchase(uuid, uuid) to service_role;
