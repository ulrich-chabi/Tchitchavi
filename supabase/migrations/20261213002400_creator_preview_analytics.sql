-- Mesure agrégée des aperçus. Aucun identifiant de lecteur ou de session n'est conservé.
create table private.creator_preview_daily (
  creator_id uuid not null references public.creators(id) on delete cascade,
  work_id uuid not null references public.works(id) on delete cascade,
  preview_date date not null,
  starts integer not null default 0 check (starts >= 0),
  primary key (work_id, preview_date)
);
alter table private.creator_preview_daily enable row level security;
revoke all on private.creator_preview_daily from public, anon, authenticated, service_role;

create or replace function public.record_creator_preview_start(p_work_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into private.creator_preview_daily as daily (creator_id, work_id, preview_date, starts)
  select w.creator_id, w.id, (clock_timestamp() at time zone 'UTC')::date, 1
  from public.works w
  join public.creators c on c.id = w.creator_id
  where w.id = p_work_id and w.status = 'published' and not w.is_demo
    and c.status = 'published' and not c.is_demo
  on conflict (work_id, preview_date) do update
    set starts = daily.starts + 1;
end;
$$;
revoke all on function public.record_creator_preview_start(uuid) from public, anon, authenticated;
grant execute on function public.record_creator_preview_start(uuid) to service_role;

create or replace function public.get_creator_preview_analytics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_creator_id uuid;
  v_start date := ((clock_timestamp() at time zone 'UTC')::date - 29);
  v_end date := (clock_timestamp() at time zone 'UTC')::date;
  v_days jsonb;
  v_previews bigint := 0;
  v_sales bigint := 0;
begin
  if (select auth.uid()) is null then raise exception 'authentication_required'; end if;

  select c.id into v_creator_id from public.creators c
  where c.profile_id = (select auth.uid()) and not c.is_demo limit 1;
  if v_creator_id is null then raise exception 'creator_required'; end if;

  with calendar as (
    select day::date as report_date from generate_series(v_start, v_end, interval '1 day') day
  ), previews as (
    select preview_date, sum(starts)::bigint as total
    from private.creator_preview_daily
    where creator_id = v_creator_id and preview_date between v_start and v_end
    group by preview_date
  ), purchases_by_day as (
    select (p.created_at at time zone 'UTC')::date as report_date, count(*)::bigint as total
    from public.purchases p
    join public.works w on w.id = p.work_id
    where w.creator_id = v_creator_id and not w.is_demo
      and not p.is_demo and p.status = 'paid'
      and p.created_at >= (v_start::timestamp at time zone 'UTC')
      and p.created_at < ((v_end + 1)::timestamp at time zone 'UTC')
    group by (p.created_at at time zone 'UTC')::date
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'date', calendar.report_date,
    'previews', coalesce(previews.total, 0),
    'sales', coalesce(purchases_by_day.total, 0)
  ) order by calendar.report_date), '[]'::jsonb),
    coalesce(sum(previews.total), 0), coalesce(sum(purchases_by_day.total), 0)
  into v_days, v_previews, v_sales
  from calendar
  left join previews on previews.preview_date = calendar.report_date
  left join purchases_by_day on purchases_by_day.report_date = calendar.report_date;

  return jsonb_build_object(
    'days', v_days,
    'preview_starts', v_previews,
    'confirmed_sales', v_sales,
    'conversion_indicator', case when v_previews > 0 then round(v_sales::numeric * 100 / v_previews, 1) else null end
  );
end;
$$;
revoke all on function public.get_creator_preview_analytics() from public, anon;
grant execute on function public.get_creator_preview_analytics() to authenticated;
