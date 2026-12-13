-- Finalisation transactionnelle des achats de démonstration.
-- Seule l'Edge Function peut appeler cette fonction; aucun client n'écrit un achat payé.

create or replace function public.complete_simulated_purchase(
  p_user_id uuid,
  p_work_id uuid,
  p_currency text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_work public.works%rowtype;
  v_amount integer;
  v_commission_rate numeric;
  v_commission numeric(14,2);
  v_creator_net numeric(14,2);
  v_purchase_id uuid;
  v_purchased_currency text;
  v_paid_at timestamptz;
begin
  if p_user_id is null or p_work_id is null or p_currency not in ('XOF', 'NGN', 'KES', 'EUR', 'USD') then
    raise exception 'invalid_checkout';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_work_id::text, 0));

  select * into v_work
  from public.works w
  where w.id = p_work_id;
  if not found or v_work.status <> 'published' then
    raise exception 'work_unavailable';
  end if;
  if exists (
    select 1 from public.creators c
    where c.id = v_work.creator_id and c.profile_id = p_user_id
  ) then
    raise exception 'self_purchase_not_allowed';
  end if;

  select p.id, p.amount, p.paid_at, p.currency into v_purchase_id, v_amount, v_paid_at, v_purchased_currency
  from public.purchases p
  where p.user_id = p_user_id and p.work_id = p_work_id
    and p.chapter_id is null and p.status = 'paid'
  limit 1;
  if found then
    insert into public.library_entries (user_id, work_id, purchase_id, is_demo)
    values (p_user_id, p_work_id, v_purchase_id, v_work.is_demo)
    on conflict (user_id, work_id) do nothing;
    return jsonb_build_object(
      'purchase_id', v_purchase_id, 'amount', v_amount, 'currency', v_purchased_currency,
      'status', 'paid', 'provider', 'simulated', 'already_owned', true, 'is_demo', v_work.is_demo
    );
  end if;

  select wp.amount into v_amount
  from public.work_prices wp
  where wp.work_id = p_work_id and wp.currency = p_currency;
  if not found and p_currency = 'XOF' then v_amount := v_work.price; end if;
  if v_amount is null or v_amount <= 0 then
    raise exception 'price_unavailable';
  end if;

  select case
    when jsonb_typeof(ps.setting_value) = 'number' then (ps.setting_value #>> '{}')::numeric
    else 25
  end into v_commission_rate
  from public.platform_settings ps
  where ps.setting_key = 'commission_rate_percent';
  v_commission_rate := coalesce(v_commission_rate, 25);
  if v_commission_rate < 0 or v_commission_rate > 100 then raise exception 'invalid_commission'; end if;
  v_commission := round(v_amount * v_commission_rate / 100, 2);
  v_creator_net := v_amount - v_commission;
  v_paid_at := clock_timestamp();

  insert into public.purchases (
    user_id, work_id, status, amount, currency, provider, provider_reference, is_demo, paid_at
  ) values (
    p_user_id, p_work_id, 'paid', v_amount, p_currency, 'simulated',
    'simulation:' || p_user_id::text || ':' || p_work_id::text,
    v_work.is_demo, v_paid_at
  ) returning id into v_purchase_id;

  insert into public.library_entries (user_id, work_id, purchase_id, is_demo)
  values (p_user_id, p_work_id, v_purchase_id, v_work.is_demo);

  if v_work.creator_id is not null then
    insert into public.creator_wallets as wallet (
      creator_id, currency, available_balance, pending_balance, lifetime_earnings, is_demo, updated_at
    ) values (
      v_work.creator_id, p_currency, 0, v_creator_net, v_creator_net, v_work.is_demo, v_paid_at
    ) on conflict (creator_id, currency) do update
      set pending_balance = wallet.pending_balance + excluded.pending_balance,
          lifetime_earnings = wallet.lifetime_earnings + excluded.lifetime_earnings,
          is_demo = wallet.is_demo and excluded.is_demo,
          updated_at = excluded.updated_at;
  end if;

  return jsonb_build_object(
    'purchase_id', v_purchase_id, 'amount', v_amount, 'currency', p_currency,
    'commission_amount', v_commission, 'creator_net', v_creator_net,
    'status', 'paid', 'provider', 'simulated', 'already_owned', false, 'is_demo', v_work.is_demo
  );
end;
$$;

revoke all on function public.complete_simulated_purchase(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.complete_simulated_purchase(uuid, uuid, text) to service_role;
