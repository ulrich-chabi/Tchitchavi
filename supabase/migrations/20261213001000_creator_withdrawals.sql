-- Les retraits réservent le solde disponible et toutes les décisions manuelles sont traçables.

alter table public.withdrawal_requests
  add column reviewed_by uuid references public.profiles(id),
  add column review_note text not null default '',
  add column payout_reference text not null default '';

create table public.creator_wallet_events (
  id uuid primary key default extensions.gen_random_uuid(),
  creator_id uuid not null references public.creators(id) on delete restrict,
  currency text not null check (currency in ('XOF', 'NGN', 'KES', 'EUR', 'USD')),
  event_type text not null check (event_type in ('pending_released', 'withdrawal_requested', 'withdrawal_rejected', 'withdrawal_paid')),
  amount numeric(14,2) not null check (amount > 0),
  withdrawal_id uuid references public.withdrawal_requests(id) on delete restrict,
  actor_id uuid not null references public.profiles(id),
  note text not null default '',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.creator_wallet_events enable row level security;
revoke all on public.creator_wallet_events from anon, authenticated;
grant select on public.creator_wallet_events to authenticated;
create policy "wallet_events_read_participant" on public.creator_wallet_events for select to authenticated
  using (exists (
    select 1 from public.creators c where c.id = creator_id and c.profile_id = (select auth.uid())
  ) or (select public.is_platform_admin()));

drop policy "withdrawals_insert_owner" on public.withdrawal_requests;
revoke insert, update, delete on public.withdrawal_requests from authenticated;
grant select on public.withdrawal_requests to authenticated;

create or replace function public.request_creator_withdrawal(
  p_amount numeric,
  p_currency text,
  p_payout_method text,
  p_payout_details jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_creator_id uuid;
  v_wallet public.creator_wallets%rowtype;
  v_withdrawal_id uuid;
  v_minimum numeric;
  v_recipient text;
  v_account text;
  v_country text;
begin
  if auth.uid() is null then raise exception 'authentication_required'; end if;
  if p_currency not in ('XOF', 'NGN', 'KES', 'EUR', 'USD') then raise exception 'unsupported_currency'; end if;
  if p_payout_method not in ('mobile_money', 'bank_transfer') then raise exception 'unsupported_payout_method'; end if;
  if p_payout_details is null or jsonb_typeof(p_payout_details) <> 'object' then raise exception 'invalid_payout_details'; end if;

  v_recipient := nullif(btrim(p_payout_details->>'recipient_name'), '');
  v_account := nullif(btrim(p_payout_details->>'account_identifier'), '');
  v_country := nullif(btrim(p_payout_details->>'country'), '');
  if v_recipient is null or length(v_recipient) > 100
    or v_account is null or length(v_account) < 4 or length(v_account) > 100
    or v_country is null or length(v_country) > 80 then
    raise exception 'invalid_payout_details';
  end if;
  if p_payout_method = 'bank_transfer' and nullif(btrim(p_payout_details->>'bank_name'), '') is null then
    raise exception 'bank_name_required';
  end if;

  select case when jsonb_typeof(setting_value) = 'number' then (setting_value #>> '{}')::numeric else null end
    into v_minimum
  from public.platform_settings where setting_key = 'withdrawal_minimum_' || p_currency;
  v_minimum := coalesce(v_minimum, case p_currency when 'XOF' then 1000 when 'NGN' then 1000 when 'KES' then 1000 else 10 end);
  if p_amount is null or p_amount < v_minimum or p_amount > 100000000 then
    raise exception 'withdrawal_amount_out_of_range';
  end if;
  if p_currency in ('XOF', 'NGN', 'KES') and p_amount <> trunc(p_amount) then
    raise exception 'fractional_local_currency_not_supported';
  end if;

  select c.id into v_creator_id from public.creators c
  where c.profile_id = auth.uid() and not c.is_demo limit 1;
  if v_creator_id is null then raise exception 'creator_profile_required'; end if;

  select * into v_wallet from public.creator_wallets cw
  where cw.creator_id = v_creator_id and cw.currency = p_currency and not cw.is_demo
  for update;
  if not found or v_wallet.available_balance < p_amount then raise exception 'insufficient_available_balance'; end if;

  update public.creator_wallets
    set available_balance = available_balance - p_amount, updated_at = now()
    where creator_id = v_creator_id and currency = p_currency;

  insert into public.withdrawal_requests (
    creator_id, amount, currency, payout_method, payout_details, status, is_demo
  ) values (
    v_creator_id, p_amount, p_currency, p_payout_method,
    jsonb_build_object(
      'recipient_name', v_recipient,
      'account_identifier', v_account,
      'country', v_country,
      'bank_name', coalesce(nullif(btrim(p_payout_details->>'bank_name'), ''), '')
    ), 'pending', false
  ) returning id into v_withdrawal_id;

  insert into public.creator_wallet_events (creator_id, currency, event_type, amount, withdrawal_id, actor_id)
  values (v_creator_id, p_currency, 'withdrawal_requested', p_amount, v_withdrawal_id, auth.uid());
  return v_withdrawal_id;
end;
$$;

create or replace function public.admin_release_pending_balance(p_creator_id uuid, p_currency text)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_wallet public.creator_wallets%rowtype;
  v_amount numeric(14,2);
begin
  if not public.is_platform_admin() then raise exception 'admin_required'; end if;
  if p_currency not in ('XOF', 'NGN', 'KES', 'EUR', 'USD') then raise exception 'unsupported_currency'; end if;
  select * into v_wallet from public.creator_wallets cw
  where cw.creator_id = p_creator_id and cw.currency = p_currency and not cw.is_demo
  for update;
  if not found or v_wallet.pending_balance <= 0 then raise exception 'no_pending_balance'; end if;
  v_amount := v_wallet.pending_balance;
  update public.creator_wallets set pending_balance = 0,
    available_balance = available_balance + v_amount, updated_at = now()
  where creator_id = p_creator_id and currency = p_currency;
  insert into public.creator_wallet_events (creator_id, currency, event_type, amount, actor_id, note)
  values (p_creator_id, p_currency, 'pending_released', v_amount, auth.uid(), 'Solde rendu disponible par l’administration.');
  return v_amount;
end;
$$;

create or replace function public.admin_review_withdrawal(
  p_withdrawal_id uuid,
  p_action text,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.withdrawal_requests%rowtype;
begin
  if not public.is_platform_admin() then raise exception 'admin_required'; end if;
  if p_action not in ('approve', 'reject') then raise exception 'invalid_withdrawal_action'; end if;
  select * into v_request from public.withdrawal_requests wr where wr.id = p_withdrawal_id for update;
  if not found or v_request.status <> 'pending' then raise exception 'withdrawal_not_pending'; end if;
  if length(coalesce(p_note, '')) > 1000 then raise exception 'review_note_too_long'; end if;

  if p_action = 'approve' then
    update public.withdrawal_requests set status = 'approved', reviewed_at = now(), reviewed_by = auth.uid(), review_note = coalesce(p_note, '')
    where id = p_withdrawal_id;
  else
    update public.withdrawal_requests set status = 'rejected', reviewed_at = now(), reviewed_by = auth.uid(), review_note = coalesce(p_note, '')
    where id = p_withdrawal_id;
    update public.creator_wallets set available_balance = available_balance + v_request.amount, updated_at = now()
    where creator_id = v_request.creator_id and currency = v_request.currency and not is_demo;
    insert into public.creator_wallet_events (creator_id, currency, event_type, amount, withdrawal_id, actor_id, note)
    values (v_request.creator_id, v_request.currency, 'withdrawal_rejected', v_request.amount, p_withdrawal_id, auth.uid(), coalesce(p_note, ''));
  end if;
end;
$$;

create or replace function public.admin_mark_withdrawal_paid(p_withdrawal_id uuid, p_reference text default '')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.withdrawal_requests%rowtype;
begin
  if not public.is_platform_admin() then raise exception 'admin_required'; end if;
  select * into v_request from public.withdrawal_requests wr where wr.id = p_withdrawal_id for update;
  if not found or v_request.status <> 'approved' then raise exception 'withdrawal_not_approved'; end if;
  if length(coalesce(p_reference, '')) > 160 then raise exception 'payout_reference_too_long'; end if;
  update public.withdrawal_requests set status = 'paid', reviewed_at = now(), reviewed_by = auth.uid(), payout_reference = coalesce(p_reference, '')
  where id = p_withdrawal_id;
  insert into public.creator_wallet_events (creator_id, currency, event_type, amount, withdrawal_id, actor_id, note)
  values (v_request.creator_id, v_request.currency, 'withdrawal_paid', v_request.amount, p_withdrawal_id, auth.uid(), coalesce(p_reference, ''));
end;
$$;

revoke all on function public.request_creator_withdrawal(numeric, text, text, jsonb) from public, anon;
revoke all on function public.admin_release_pending_balance(uuid, text) from public, anon;
revoke all on function public.admin_review_withdrawal(uuid, text, text) from public, anon;
revoke all on function public.admin_mark_withdrawal_paid(uuid, text) from public, anon;
grant execute on function public.request_creator_withdrawal(numeric, text, text, jsonb) to authenticated;
grant execute on function public.admin_release_pending_balance(uuid, text) to authenticated;
grant execute on function public.admin_review_withdrawal(uuid, text, text) to authenticated;
grant execute on function public.admin_mark_withdrawal_paid(uuid, text) to authenticated;
