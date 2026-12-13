-- Autorise les créateurs à définir leurs prix zone par zone, sans conversion implicite.

grant insert, update, delete on public.work_prices to authenticated;

create policy "work_prices_insert_creator_owned" on public.work_prices for insert to authenticated
  with check (
    not is_demo and exists (
      select 1 from public.works w
      join public.creators c on c.id = w.creator_id
      where w.id = work_prices.work_id and c.profile_id = (select auth.uid()) and not w.is_demo
    )
  );

create policy "work_prices_update_creator_owned" on public.work_prices for update to authenticated
  using (exists (
    select 1 from public.works w
    join public.creators c on c.id = w.creator_id
    where w.id = work_prices.work_id and c.profile_id = (select auth.uid()) and not w.is_demo
  ))
  with check (not is_demo and exists (
    select 1 from public.works w
    join public.creators c on c.id = w.creator_id
    where w.id = work_prices.work_id and c.profile_id = (select auth.uid()) and not w.is_demo
  ));

create policy "work_prices_delete_creator_owned" on public.work_prices for delete to authenticated
  using ((not is_demo and exists (
    select 1 from public.works w
    join public.creators c on c.id = w.creator_id
    where w.id = work_prices.work_id and c.profile_id = (select auth.uid()) and not w.is_demo
  )) or (select public.is_platform_admin()));
