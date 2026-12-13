-- Valeurs commerciales modifiables par un admin, avec historique des décisions.

insert into public.platform_settings (setting_key, setting_value, is_public)
values
  ('withdrawal_minimum_XOF', '1000'::jsonb, false),
  ('withdrawal_minimum_NGN', '1000'::jsonb, false),
  ('withdrawal_minimum_KES', '1000'::jsonb, false),
  ('withdrawal_minimum_EUR', '10'::jsonb, false),
  ('withdrawal_minimum_USD', '10'::jsonb, false)
on conflict (setting_key) do nothing;

create table public.platform_setting_events (
  id uuid primary key default extensions.gen_random_uuid(),
  setting_key text not null,
  old_value jsonb not null,
  new_value jsonb not null,
  actor_id uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.platform_setting_events enable row level security;
revoke all on public.platform_setting_events from anon, authenticated;
grant select on public.platform_setting_events to authenticated;
create policy "platform_setting_events_admin_read" on public.platform_setting_events for select to authenticated
  using ((select public.is_platform_admin()));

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

revoke all on function public.admin_update_platform_setting(text, jsonb) from public, anon;
grant execute on function public.admin_update_platform_setting(text, jsonb) to authenticated;
