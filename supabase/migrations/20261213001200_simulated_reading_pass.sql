-- Pass de démonstration à durée fixe; il ne remplace jamais les achats à vie.

alter table public.works add column pass_eligible boolean not null default false;

create or replace function public.guard_pass_eligibility()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.pass_eligible and not public.is_platform_admin() then raise exception 'admin_required_for_pass_curation'; end if;
  elsif new.pass_eligible is distinct from old.pass_eligible and not public.is_platform_admin() then
    raise exception 'admin_required_for_pass_curation';
  end if;
  return new;
end;
$$;

create trigger guard_pass_eligibility_before_write
  before insert or update on public.works
  for each row execute function public.guard_pass_eligibility();

insert into public.platform_settings (setting_key, setting_value, is_public)
values
  ('pass_monthly_price_XOF', '3000'::jsonb, true),
  ('pass_monthly_price_NGN', '5000'::jsonb, true),
  ('pass_monthly_price_KES', '500'::jsonb, true),
  ('pass_monthly_price_EUR', '5'::jsonb, true),
  ('pass_monthly_price_USD', '5'::jsonb, true)
on conflict (setting_key) do nothing;

create or replace function public.admin_update_platform_setting(p_key text, p_value jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_number numeric;
begin
  if not public.is_platform_admin() then raise exception 'admin_required'; end if;
  if jsonb_typeof(p_value) <> 'number' then raise exception 'numeric_setting_required'; end if;
  v_number := (p_value #>> '{}')::numeric;

  if p_key = 'commission_rate_percent' then
    if v_number < 0 or v_number > 100 then raise exception 'commission_out_of_range'; end if;
  elsif p_key in ('withdrawal_minimum_XOF', 'withdrawal_minimum_NGN', 'withdrawal_minimum_KES', 'withdrawal_minimum_EUR', 'withdrawal_minimum_USD') then
    if v_number < 1 or v_number > 100000000 then raise exception 'withdrawal_minimum_out_of_range'; end if;
    if p_key in ('withdrawal_minimum_XOF', 'withdrawal_minimum_NGN', 'withdrawal_minimum_KES') and v_number <> trunc(v_number) then
      raise exception 'fractional_local_currency_not_supported';
    end if;
  elsif p_key in ('pass_monthly_price_XOF', 'pass_monthly_price_NGN', 'pass_monthly_price_KES', 'pass_monthly_price_EUR', 'pass_monthly_price_USD') then
    if v_number < 1 or v_number > 100000000 or v_number <> trunc(v_number) then raise exception 'pass_price_out_of_range'; end if;
  else
    raise exception 'setting_not_editable';
  end if;

  select setting_value into v_old from public.platform_settings where setting_key = p_key for update;
  if not found then raise exception 'setting_not_found'; end if;
  update public.platform_settings set setting_value = p_value, updated_by = auth.uid() where setting_key = p_key;
  insert into public.platform_setting_events (setting_key, old_value, new_value, actor_id)
  values (p_key, v_old, p_value, auth.uid());
end;
$$;

create or replace function public.start_simulated_reading_pass(p_currency text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_price integer;
  v_subscription public.pass_subscriptions%rowtype;
  v_subscription_id uuid;
  v_now timestamptz := clock_timestamp();
begin
  if v_user_id is null then raise exception 'authentication_required'; end if;
  if p_currency not in ('XOF', 'NGN', 'KES', 'EUR', 'USD') then raise exception 'unsupported_currency'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text || ':reading-pass', 0));

  select * into v_subscription from public.pass_subscriptions ps
  where ps.user_id = v_user_id and ps.status = 'active' and ps.period_end > v_now and not ps.is_demo
  order by ps.period_end desc limit 1 for update;
  if found then
    return jsonb_build_object('subscription_id', v_subscription.id, 'status', 'active', 'currency', v_subscription.currency,
      'amount', v_subscription.amount, 'period_end', v_subscription.period_end, 'already_active', true);
  end if;

  select case when jsonb_typeof(setting_value) = 'number' then (setting_value #>> '{}')::integer else null end
    into v_price from public.platform_settings where setting_key = 'pass_monthly_price_' || p_currency;
  if v_price is null or v_price <= 0 then raise exception 'pass_price_unavailable'; end if;

  insert into public.pass_subscriptions (user_id, plan, status, currency, amount, provider, period_start, period_end, is_demo)
  values (v_user_id, '30_days', 'active', p_currency, v_price, 'simulated', v_now, v_now + interval '30 days', false)
  returning id into v_subscription_id;
  update public.pass_subscriptions set provider_reference = 'simulation:' || v_subscription_id::text where id = v_subscription_id;

  return jsonb_build_object('subscription_id', v_subscription_id, 'status', 'active', 'currency', p_currency,
    'amount', v_price, 'period_end', v_now + interval '30 days', 'already_active', false,
    'simulation_notice', 'Aucun débit réel n’a été effectué.');
end;
$$;

revoke all on function public.start_simulated_reading_pass(text) from public, anon;
grant execute on function public.start_simulated_reading_pass(text) to authenticated;
