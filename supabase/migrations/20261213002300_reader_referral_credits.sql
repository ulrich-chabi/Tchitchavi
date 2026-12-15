create table public.reader_referral_credit_settings (
  currency text primary key check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  credit_amount integer not null default 0 check (credit_amount between 0 and 1000000),
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.reader_referral_credit_settings (currency, credit_amount)
values ('XOF', 0), ('NGN', 0), ('KES', 0), ('EUR', 0), ('USD', 0);
alter table public.reader_referral_credit_settings enable row level security;
revoke all on public.reader_referral_credit_settings from anon, authenticated;
grant select on public.reader_referral_credit_settings to anon, authenticated;
create policy "reader_referral_credit_settings_public_read" on public.reader_referral_credit_settings for select to anon, authenticated
  using (true);

create table public.reader_referral_codes (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  code text not null unique check (code ~ '^[A-F0-9]{16}$'),
  created_at timestamptz not null default now()
);
alter table public.reader_referral_codes enable row level security;
revoke all on public.reader_referral_codes from anon, authenticated;
grant select on public.reader_referral_codes to authenticated;
create policy "reader_referral_codes_read_own" on public.reader_referral_codes for select to authenticated
  using (user_id = (select auth.uid()));

create table public.reader_referrals (
  referred_user_id uuid primary key references public.profiles(id) on delete cascade,
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referral_code text not null,
  status text not null default 'pending' check (status in ('pending', 'qualified', 'rewarded')),
  qualifying_purchase_id uuid references public.purchases(id) on delete set null,
  purchase_currency text check (purchase_currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  credit_amount integer not null default 0 check (credit_amount between 0 and 1000000),
  created_at timestamptz not null default now(),
  qualified_at timestamptz,
  rewarded_at timestamptz,
  check (referred_user_id <> referrer_id)
);
create index reader_referrals_referrer_idx on public.reader_referrals(referrer_id, created_at desc);
alter table public.reader_referrals enable row level security;
revoke all on public.reader_referrals from anon, authenticated;
grant select on public.reader_referrals to authenticated;
create policy "reader_referrals_read_participants" on public.reader_referrals for select to authenticated
  using (referrer_id = (select auth.uid()) or referred_user_id = (select auth.uid()));

create table public.reader_referral_credit_balances (
  user_id uuid not null references public.profiles(id) on delete cascade,
  currency text not null check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  available_amount integer not null default 0 check (available_amount >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, currency)
);
alter table public.reader_referral_credit_balances enable row level security;
revoke all on public.reader_referral_credit_balances from anon, authenticated;
grant select on public.reader_referral_credit_balances to authenticated;
create policy "reader_referral_credit_balances_read_own" on public.reader_referral_credit_balances for select to authenticated
  using (user_id = (select auth.uid()));

create table public.reader_referral_credit_events (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  currency text not null check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  amount integer not null check (amount > 0),
  event_type text not null check (event_type in ('referral_award', 'purchase_redemption')),
  referral_id uuid references public.reader_referrals(referred_user_id) on delete set null,
  purchase_id uuid references public.purchases(id) on delete set null,
  created_at timestamptz not null default now(),
  check ((event_type = 'referral_award' and purchase_id is null)
      or (event_type = 'purchase_redemption' and referral_id is null))
);
create unique index reader_referral_award_once_idx on public.reader_referral_credit_events(user_id, referral_id) where event_type = 'referral_award';
create unique index reader_referral_redemption_once_idx on public.reader_referral_credit_events(user_id, purchase_id) where event_type = 'purchase_redemption';
create index reader_referral_credit_events_user_idx on public.reader_referral_credit_events(user_id, created_at desc);
alter table public.reader_referral_credit_events enable row level security;
revoke all on public.reader_referral_credit_events from anon, authenticated;
grant select on public.reader_referral_credit_events to authenticated;
create policy "reader_referral_credit_events_read_own" on public.reader_referral_credit_events for select to authenticated
  using (user_id = (select auth.uid()));

alter table public.purchases add column credit_applied integer not null default 0 check (credit_applied between 0 and amount);

create or replace function public.get_or_create_reader_referral_code()
returns text language plpgsql security definer set search_path = '' as $$
declare v_code text;
begin
  if (select auth.uid()) is null then raise exception 'authentication_required'; end if;
  if exists (select 1 from public.profiles where id = (select auth.uid()) and is_demo) then raise exception 'demo_account_not_eligible'; end if;
  insert into public.reader_referral_codes(user_id, code)
    values ((select auth.uid()), upper(encode(extensions.gen_random_bytes(8), 'hex')))
    on conflict (user_id) do nothing;
  select code into v_code from public.reader_referral_codes where user_id = (select auth.uid());
  return v_code;
end $$;
revoke all on function public.get_or_create_reader_referral_code() from public, anon;
grant execute on function public.get_or_create_reader_referral_code() to authenticated;

create or replace function public.claim_reader_referral_code(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user_id uuid := (select auth.uid()); v_referrer_id uuid;
begin
  if v_user_id is null then raise exception 'authentication_required'; end if;
  if exists (select 1 from public.profiles where id = v_user_id and is_demo) then raise exception 'demo_account_not_eligible'; end if;
  if p_code is null or length(trim(p_code)) <> 16 then raise exception 'invalid_referral_code'; end if;
  perform pg_advisory_xact_lock(hashtextextended('reader-referral:' || v_user_id::text, 0));
  select user_id into v_referrer_id from public.reader_referral_codes where code = upper(trim(p_code));
  if not found then raise exception 'invalid_referral_code'; end if;
  if v_referrer_id = v_user_id then raise exception 'self_referral_not_allowed'; end if;
  if exists (select 1 from public.purchases where user_id = v_user_id and status = 'paid' and not is_demo)
     or exists (select 1 from public.preorders where user_id = v_user_id and status = 'paid' and not is_demo)
     or exists (select 1 from public.bundle_purchases where user_id = v_user_id and status = 'paid' and not is_demo) then
    raise exception 'referral_must_precede_first_purchase';
  end if;
  insert into public.reader_referrals(referred_user_id, referrer_id, referral_code)
    values (v_user_id, v_referrer_id, upper(trim(p_code))) on conflict (referred_user_id) do nothing;
  if not found then raise exception 'referral_already_claimed'; end if;
  return jsonb_build_object('status', 'pending');
end $$;
revoke all on function public.claim_reader_referral_code(text) from public, anon;
grant execute on function public.claim_reader_referral_code(text) to authenticated;

create or replace function public.grant_reader_referral_credit(p_referral_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_referral public.reader_referrals%rowtype; v_amount integer; v_user_id uuid; v_event_id uuid;
begin
  select * into v_referral from public.reader_referrals where referred_user_id = p_referral_user_id for update;
  if not found or v_referral.status <> 'qualified' then return; end if;
  select credit_amount into v_amount from public.reader_referral_credit_settings where currency = v_referral.purchase_currency;
  if coalesce(v_amount, 0) <= 0 then return; end if;
  foreach v_user_id in array array[v_referral.referrer_id, v_referral.referred_user_id] loop
    insert into public.reader_referral_credit_events(user_id, currency, amount, event_type, referral_id)
      values (v_user_id, v_referral.purchase_currency, v_amount, 'referral_award', v_referral.referred_user_id)
      on conflict do nothing returning id into v_event_id;
    if v_event_id is not null then
      insert into public.reader_referral_credit_balances(user_id, currency, available_amount, updated_at)
        values (v_user_id, v_referral.purchase_currency, v_amount, clock_timestamp())
        on conflict (user_id, currency) do update
          set available_amount = public.reader_referral_credit_balances.available_amount + excluded.available_amount,
              updated_at = excluded.updated_at;
    end if;
    v_event_id := null;
  end loop;
  update public.reader_referrals set status = 'rewarded', credit_amount = v_amount, rewarded_at = clock_timestamp()
    where referred_user_id = p_referral_user_id;
end $$;
revoke all on function public.grant_reader_referral_credit(uuid) from public, anon, authenticated;

create or replace function public.consume_reader_referral_credit(p_user_id uuid, p_currency text, p_purchase_id uuid, p_gross_amount integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_available integer; v_applied integer;
begin
  select available_amount into v_available from public.reader_referral_credit_balances
    where user_id = p_user_id and currency = p_currency for update;
  if not found or v_available <= 0 then return 0; end if;
  v_applied := least(v_available, greatest(0, p_gross_amount));
  if v_applied <= 0 then return 0; end if;
  update public.reader_referral_credit_balances set available_amount = available_amount - v_applied, updated_at = clock_timestamp()
    where user_id = p_user_id and currency = p_currency;
  insert into public.reader_referral_credit_events(user_id, currency, amount, event_type, purchase_id)
    values (p_user_id, p_currency, v_applied, 'purchase_redemption', p_purchase_id);
  update public.purchases set credit_applied = v_applied where id = p_purchase_id;
  return v_applied;
end $$;
revoke all on function public.consume_reader_referral_credit(uuid, text, uuid, integer) from public, anon, authenticated;

create or replace function public.record_reader_referral_purchase()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_prior_purchase boolean; v_referral_user_id uuid;
begin
  if new.status <> 'paid' or new.is_demo then return new; end if;

  -- Only whole-work simulated checkouts consume store credit. Chapter and bundle lines remain unchanged.
  if new.chapter_id is null and new.provider_reference like 'simulation:%' then
    perform public.consume_reader_referral_credit(new.user_id, new.currency, new.id, new.amount);
  end if;

  if exists (select 1 from public.reader_referrals r where r.referred_user_id = new.user_id and r.status = 'pending') then
    perform pg_advisory_xact_lock(hashtextextended('reader-referral:' || new.user_id::text, 0));
    select exists (select 1 from public.purchases p where p.user_id = new.user_id and p.status = 'paid' and not p.is_demo and p.id <> new.id)
       or exists (select 1 from public.preorders po where po.user_id = new.user_id and po.status = 'paid' and not po.is_demo and po.provider_reference <> new.provider_reference)
       or exists (select 1 from public.bundle_purchases bp where bp.user_id = new.user_id and bp.status = 'paid' and not bp.is_demo
          and (new.provider_reference not like 'simulation-bundle-item:%'
               or bp.id::text <> split_part(new.provider_reference, ':', 2)))
      into v_prior_purchase;
    if not v_prior_purchase then
      update public.reader_referrals set status = 'qualified', qualifying_purchase_id = new.id,
        purchase_currency = new.currency, qualified_at = clock_timestamp()
        where referred_user_id = new.user_id and status = 'pending' returning referred_user_id into v_referral_user_id;
      if found then perform public.grant_reader_referral_credit(v_referral_user_id); end if;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.record_reader_referral_purchase() from public, anon, authenticated;
create trigger purchases_reader_referral_credit
  after insert on public.purchases for each row execute function public.record_reader_referral_purchase();

create or replace function public.admin_set_reader_referral_credit(p_currency text, p_amount integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_granted integer := 0; v_referral record;
begin
  if not public.is_platform_admin() then raise exception 'admin_required'; end if;
  if p_currency not in ('XOF', 'NGN', 'KES', 'EUR', 'USD') or p_amount is null or p_amount < 0 or p_amount > 1000000 then
    raise exception 'invalid_referral_credit_amount';
  end if;
  update public.reader_referral_credit_settings set credit_amount = p_amount, updated_by = (select auth.uid()), updated_at = clock_timestamp()
    where currency = p_currency;
  for v_referral in select referred_user_id from public.reader_referrals where status = 'qualified' and purchase_currency = p_currency loop
    perform public.grant_reader_referral_credit(v_referral.referred_user_id);
    v_granted := v_granted + 1;
  end loop;
  return jsonb_build_object('currency', p_currency, 'credit_amount', p_amount, 'qualified_referrals_checked', v_granted);
end $$;
revoke all on function public.admin_set_reader_referral_credit(text, integer) from public, anon, authenticated;
grant execute on function public.admin_set_reader_referral_credit(text, integer) to authenticated;
