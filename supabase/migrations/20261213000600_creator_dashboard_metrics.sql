-- Résumé des ventes du créateur sans exposer les identifiants ni les lignes d'achat des lecteurs.

create or replace function public.get_creator_dashboard_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_creator_id uuid;
  v_work_count bigint := 0;
  v_published_count bigint := 0;
  v_sale_count bigint := 0;
  v_reader_count bigint := 0;
  v_wallets jsonb := '[]'::jsonb;
begin
  if auth.uid() is null then
    raise exception 'authentication_required';
  end if;

  select c.id into v_creator_id
  from public.creators c
  where c.profile_id = auth.uid() and not c.is_demo
  limit 1;

  if v_creator_id is null then
    return jsonb_build_object(
      'works_total', 0, 'works_published', 0, 'paid_sales', 0, 'unique_readers', 0, 'wallets', v_wallets
    );
  end if;

  select count(*), count(*) filter (where w.status = 'published')
    into v_work_count, v_published_count
  from public.works w
  where w.creator_id = v_creator_id and not w.is_demo;

  select count(*), count(distinct p.user_id)
    into v_sale_count, v_reader_count
  from public.purchases p
  join public.works w on w.id = p.work_id
  where w.creator_id = v_creator_id and not w.is_demo and not p.is_demo and p.status = 'paid';

  select coalesce(jsonb_agg(jsonb_build_object(
    'currency', cw.currency,
    'available_balance', cw.available_balance,
    'pending_balance', cw.pending_balance,
    'lifetime_earnings', cw.lifetime_earnings
  ) order by cw.currency), '[]'::jsonb)
    into v_wallets
  from public.creator_wallets cw
  where cw.creator_id = v_creator_id and not cw.is_demo;

  return jsonb_build_object(
    'works_total', v_work_count,
    'works_published', v_published_count,
    'paid_sales', v_sale_count,
    'unique_readers', v_reader_count,
    'wallets', v_wallets
  );
end;
$$;

revoke all on function public.get_creator_dashboard_metrics() from public, anon;
grant execute on function public.get_creator_dashboard_metrics() to authenticated;
