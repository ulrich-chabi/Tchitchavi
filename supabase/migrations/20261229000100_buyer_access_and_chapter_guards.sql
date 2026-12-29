-- ============================================================================
-- AFROCOMICS N2 v4.0 — Cohérence métier : accès permanent des acheteurs
-- même si une série/un chapitre est retiré de la vente publique.
-- ============================================================================

create or replace function private.has_paid_work(p_work_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.purchases p
    where p.work_id = p_work_id
      and p.user_id = (select auth.uid())
      and p.status = 'paid'
  );
$$;
revoke all on function private.has_paid_work(uuid) from public, anon;
grant execute on function private.has_paid_work(uuid) to authenticated;

create or replace function private.has_paid_chapter(p_work_id uuid, p_chapter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.purchases p
    where p.work_id = p_work_id
      and (p.chapter_id = p_chapter_id or p.chapter_id is null)
      and p.user_id = (select auth.uid())
      and p.status = 'paid'
  );
$$;
revoke all on function private.has_paid_chapter(uuid, uuid) from public, anon;
grant execute on function private.has_paid_chapter(uuid, uuid) to authenticated;

drop policy if exists works_select_buyer on public.works;
create policy works_select_buyer
  on public.works
  for select
  to authenticated
  using (private.has_paid_work(id));

drop policy if exists work_chapters_select_buyer on public.work_chapters;
create policy work_chapters_select_buyer
  on public.work_chapters
  for select
  to authenticated
  using (private.has_paid_chapter(work_id, id));
