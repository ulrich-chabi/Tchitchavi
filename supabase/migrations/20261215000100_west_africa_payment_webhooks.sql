-- Paiements réels Afrique de l'Ouest / Bénin (FedaPay, Wave, KKiaPay, CinetPay) et journal idempotent des webhooks.
-- Seule l'Edge Function (service_role) appelle complete_provider_purchase après vérification cryptographique de signature.

alter table public.purchases
  add column if not exists payment_channel text;

create table if not exists private.payment_webhook_events (
  id uuid primary key default extensions.gen_random_uuid(),
  provider text not null check (provider in ('fedapay', 'wave', 'kkiapay', 'cinetpay')),
  event_id text not null,
  event_type text not null,
  provider_reference text,
  status text not null default 'received' check (status in ('received', 'processed', 'ignored', 'failed')),
  error_code text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, event_id)
);

create index if not exists payment_webhook_events_ref_idx
  on private.payment_webhook_events (provider, provider_reference);
alter table private.payment_webhook_events enable row level security;
revoke all on private.payment_webhook_events from public, anon, authenticated;

create or replace function public.complete_provider_purchase(
  p_user_id uuid,
  p_work_id uuid,
  p_currency text,
  p_provider text,
  p_provider_reference text,
  p_payment_channel text,
  p_paid_amount integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_work public.works%rowtype;
  v_expected_amount integer;
  v_commission_rate numeric;
  v_commission numeric(14,2);
  v_creator_net numeric(14,2);
  v_purchase_id uuid;
  v_purchased_currency text;
  v_paid_at timestamptz;
begin
  if p_user_id is null or p_work_id is null
     or p_currency not in ('XOF', 'NGN', 'KES', 'EUR', 'USD')
     or p_provider not in ('fedapay', 'wave', 'kkiapay', 'cinetpay')
     or p_provider_reference is null or length(trim(p_provider_reference)) < 3
     or p_paid_amount is null or p_paid_amount <= 0 then
    raise exception 'invalid_provider_checkout';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_work_id::text, 0));

  -- Idempotence sur la référence fournisseur.
  select p.id, p.amount, p.currency into v_purchase_id, v_expected_amount, v_purchased_currency
  from public.purchases p
  where p.provider = p_provider and p.provider_reference = p_provider_reference
  limit 1;
  if found then
    return jsonb_build_object(
      'purchase_id', v_purchase_id, 'amount', v_expected_amount, 'currency', v_purchased_currency,
      'status', 'paid', 'provider', p_provider, 'already_owned', true
    );
  end if;

  select * into v_work
  from public.works w
  where w.id = p_work_id;
  if not found or v_work.status <> 'published' or v_work.is_demo then
    raise exception 'work_unavailable';
  end if;
  if exists (
    select 1 from public.creators c
    where c.id = v_work.creator_id and c.profile_id = p_user_id
  ) then
    raise exception 'self_purchase_not_allowed';
  end if;
  if exists (
    select 1 from public.purchases p
    where p.user_id = p_user_id and p.work_id = p_work_id
      and p.chapter_id is not null and p.status = 'paid'
  ) then
    raise exception 'chapter_purchase_exists';
  end if;

  select p.id, p.amount, p.currency into v_purchase_id, v_expected_amount, v_purchased_currency
  from public.purchases p
  where p.user_id = p_user_id and p.work_id = p_work_id
    and p.chapter_id is null and p.status = 'paid'
  limit 1;
  if found then
    insert into public.library_entries (user_id, work_id, purchase_id, is_demo)
    values (p_user_id, p_work_id, v_purchase_id, false)
    on conflict (user_id, work_id) do nothing;
    return jsonb_build_object(
      'purchase_id', v_purchase_id, 'amount', v_expected_amount, 'currency', v_purchased_currency,
      'status', 'paid', 'provider', p_provider, 'already_owned', true
    );
  end if;

  select wp.amount into v_expected_amount
  from public.work_prices wp
  where wp.work_id = p_work_id and wp.currency = p_currency;
  if not found and p_currency = 'XOF' then v_expected_amount := v_work.price; end if;
  if v_expected_amount is null or v_expected_amount <= 0 then
    raise exception 'price_unavailable';
  end if;
  if p_paid_amount < v_expected_amount then
    raise exception 'amount_mismatch';
  end if;

  select case
    when jsonb_typeof(ps.setting_value) = 'number' then (ps.setting_value #>> '{}')::numeric
    else 25
  end into v_commission_rate
  from public.platform_settings ps
  where ps.setting_key = 'commission_rate_percent';
  v_commission_rate := coalesce(v_commission_rate, 25);
  if v_commission_rate < 0 or v_commission_rate > 100 then raise exception 'invalid_commission'; end if;
  v_commission := round(p_paid_amount * v_commission_rate / 100, 2);
  v_creator_net := p_paid_amount - v_commission;
  v_paid_at := clock_timestamp();

  insert into public.purchases (
    user_id, work_id, status, amount, currency, provider, provider_reference, payment_channel, is_demo, paid_at
  ) values (
    p_user_id, p_work_id, 'paid', p_paid_amount, p_currency, p_provider, p_provider_reference,
    nullif(trim(coalesce(p_payment_channel, '')), ''), false, v_paid_at
  ) returning id into v_purchase_id;

  insert into public.library_entries (user_id, work_id, purchase_id, is_demo)
  values (p_user_id, p_work_id, v_purchase_id, false)
  on conflict (user_id, work_id) do nothing;

  if v_work.creator_id is not null then
    insert into public.creator_wallets as wallet (
      creator_id, currency, available_balance, pending_balance, lifetime_earnings, is_demo, updated_at
    ) values (
      v_work.creator_id, p_currency, 0, v_creator_net, v_creator_net, false, v_paid_at
    ) on conflict (creator_id, currency) do update
      set pending_balance = wallet.pending_balance + excluded.pending_balance,
          lifetime_earnings = wallet.lifetime_earnings + excluded.lifetime_earnings,
          is_demo = wallet.is_demo and excluded.is_demo,
          updated_at = excluded.updated_at;
  end if;

  return jsonb_build_object(
    'purchase_id', v_purchase_id, 'amount', p_paid_amount, 'currency', p_currency,
    'commission_amount', v_commission, 'creator_net', v_creator_net,
    'status', 'paid', 'provider', p_provider, 'already_owned', false
  );
end;
$$;

revoke all on function public.complete_provider_purchase(uuid, uuid, text, text, text, text, integer) from public, anon, authenticated;
grant execute on function public.complete_provider_purchase(uuid, uuid, text, text, text, text, integer) to service_role;
