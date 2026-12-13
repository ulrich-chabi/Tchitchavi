-- File de signalements consultable uniquement par les personnes concernées et l'administration.

alter table public.reports add constraint reports_single_target check (num_nonnulls(work_id, comment_id) = 1);
drop policy "reports_insert_own" on public.reports;
create policy "reports_insert_own" on public.reports for insert to authenticated
  with check (
    reporter_id = (select auth.uid()) and not is_demo and status = 'open'
    and (
      (work_id is not null and exists (
        select 1 from public.works w where w.id = reports.work_id and w.status = 'published' and not w.is_demo
      ))
      or (comment_id is not null and exists (
        select 1 from public.comments c join public.works w on w.id = c.work_id
        where c.id = reports.comment_id and c.status = 'visible' and w.status = 'published' and not w.is_demo
      ))
    )
  );

grant update (status, resolved_at) on public.reports to authenticated;
create policy "reports_admin_update_status" on public.reports for update to authenticated
  using ((select public.is_platform_admin()))
  with check ((select public.is_platform_admin()) and status in ('open', 'reviewing', 'resolved', 'dismissed'));

create index reports_open_created_idx on public.reports (created_at asc) where status in ('open', 'reviewing');
