-- Public discovery can order works by confirmed, non-demo purchases without
-- exposing buyer identities or purchase totals.
create index purchases_public_popularity_idx
  on public.purchases (work_id, paid_at desc)
  where status = 'paid' and not is_demo;

create or replace function public.get_public_work_popularity()
returns table (work_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select p.work_id
  from public.purchases p
  join public.works w on w.id = p.work_id
  where p.status = 'paid'
    and not p.is_demo
    and p.is_demo = w.is_demo
    and w.status = 'published'
  group by p.work_id
  order by count(*) desc, max(p.paid_at) desc nulls last, p.work_id
$$;

revoke all on function public.get_public_work_popularity() from public;
grant execute on function public.get_public_work_popularity() to anon, authenticated;
