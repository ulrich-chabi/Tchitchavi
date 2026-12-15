-- Pourboires simulés avec contrôle serveur, commission et événement de portefeuille.
alter table public.creator_wallet_events drop constraint creator_wallet_events_event_type_check;
alter table public.creator_wallet_events add constraint creator_wallet_events_event_type_check
  check (event_type in ('pending_released', 'withdrawal_requested', 'withdrawal_rejected', 'withdrawal_paid', 'tip_received'));

create unique index creator_tips_provider_reference_unique
  on public.creator_tips (provider, provider_reference) where provider_reference is not null;

create or replace function public.complete_simulated_creator_tip(
  p_supporter_id uuid,
  p_creator_id uuid,
  p_amount integer,
  p_currency text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_creator public.creators%rowtype;
  v_minimum integer;
  v_commission_rate numeric;
  v_commission numeric(14,2);
  v_creator_net numeric(14,2);
  v_tip_id uuid;
begin
  if p_supporter_id is null or p_creator_id is null or p_amount is null
    or p_currency not in ('XOF', 'NGN', 'KES', 'EUR', 'USD')
    or p_amount > 100000000 then
    raise exception 'invalid_tip';
  end if;
  v_minimum := case when p_currency in ('XOF', 'NGN', 'KES') then 100 else 1 end;
  if p_amount < v_minimum then raise exception 'tip_below_minimum'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_supporter_id::text || ':' || p_creator_id::text || ':tip', 0));

  select * into v_creator from public.creators c where c.id = p_creator_id and c.status = 'published' and not c.is_demo;
  if not found then raise exception 'creator_unavailable'; end if;
  if v_creator.profile_id = p_supporter_id then raise exception 'self_tip_not_allowed'; end if;

  select case when jsonb_typeof(setting_value) = 'number' then (setting_value #>> '{}')::numeric else 25 end
    into v_commission_rate from public.platform_settings where setting_key = 'commission_rate_percent';
  v_commission_rate := coalesce(v_commission_rate, 25);
  if v_commission_rate < 0 or v_commission_rate > 100 then raise exception 'invalid_commission'; end if;
  v_commission := round(p_amount * v_commission_rate / 100, 2);
  v_creator_net := p_amount - v_commission;

  insert into public.creator_tips (supporter_id, creator_id, status, amount, currency, provider, provider_reference, is_demo)
  values (p_supporter_id, p_creator_id, 'paid', p_amount, p_currency, 'simulated',
    'simulation-tip:' || extensions.gen_random_uuid()::text, false)
  returning id into v_tip_id;

  insert into public.creator_wallets as wallet (creator_id, currency, available_balance, pending_balance, lifetime_earnings, is_demo, updated_at)
  values (p_creator_id, p_currency, 0, v_creator_net, v_creator_net, false, clock_timestamp())
  on conflict (creator_id, currency) do update set
    pending_balance = wallet.pending_balance + excluded.pending_balance,
    lifetime_earnings = wallet.lifetime_earnings + excluded.lifetime_earnings,
    is_demo = false,
    updated_at = excluded.updated_at;

  if v_creator_net > 0 then
    insert into public.creator_wallet_events (creator_id, currency, event_type, amount, actor_id, note, is_demo)
    values (p_creator_id, p_currency, 'tip_received', v_creator_net, p_supporter_id,
      'Pourboire simulé · ' || v_tip_id::text, false);
  end if;

  return jsonb_build_object('tip_id', v_tip_id, 'amount', p_amount, 'currency', p_currency,
    'commission_amount', v_commission, 'creator_net', v_creator_net, 'status', 'paid', 'provider', 'simulated',
    'simulation_notice', 'Aucun paiement réel n’a été effectué.');
end;
$$;

revoke all on function public.complete_simulated_creator_tip(uuid, uuid, integer, text) from public, anon, authenticated;
grant execute on function public.complete_simulated_creator_tip(uuid, uuid, integer, text) to service_role;
