-- ============================================================================
-- AFROCOMICS N2 — Séparation propre des politiques SELECT anon / authenticated
-- et autorisation EXECUTE des helpers RLS lecture seule pour authenticated.
-- Le schéma `private` reste non exposé par PostgREST (Data API).
-- ============================================================================

grant usage on schema private to authenticated;

grant execute on function private.is_platform_admin() to authenticated, service_role;
grant execute on function private.owns_creator(uuid) to authenticated, service_role;
grant execute on function private.owns_work(uuid) to authenticated, service_role;

-- 1. public.creators : anon ne lit que les créateurs publiés (sans appeler private.*)
drop policy if exists "creators_select_public_or_own" on public.creators;

create policy "creators_select_anon_published"
  on public.creators for select to anon
  using (status = 'published');

create policy "creators_select_auth_public_or_own_or_admin"
  on public.creators for select to authenticated
  using (
    status = 'published'
    or profile_id = (select auth.uid())
    or (select private.is_platform_admin())
  );

-- 2. public.works : anon ne lit que les œuvres publiées (sans appeler private.*)
drop policy if exists "works_select_public_or_owner_or_admin" on public.works;

create policy "works_select_anon_published"
  on public.works for select to anon
  using (status = 'published');

create policy "works_select_auth_public_or_owner_or_admin"
  on public.works for select to authenticated
  using (
    status = 'published'
    or (select private.owns_creator(creator_id))
    or (select private.is_platform_admin())
  );

-- 3. public.work_chapters : anon ne lit que les chapitres publiés d'œuvres publiées
drop policy if exists "work_chapters_select_public_or_owner" on public.work_chapters;

create policy "work_chapters_select_anon_published"
  on public.work_chapters for select to anon
  using (
    status = 'published'
    and exists (select 1 from public.works w where w.id = work_id and w.status = 'published')
  );

create policy "work_chapters_select_auth_public_or_owner_or_admin"
  on public.work_chapters for select to authenticated
  using (
    (
      status = 'published'
      and exists (select 1 from public.works w where w.id = work_id and w.status = 'published')
    )
    or (select private.owns_work(work_id))
    or (select private.is_platform_admin())
  );
