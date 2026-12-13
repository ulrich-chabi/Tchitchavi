-- Autorise la publication directe du créateur propriétaire et les chargements dans son espace.
-- Les fichiers de lecture restent privés; les lecteurs passent par get-preview-pages.

grant update on public.profiles to authenticated;
create policy "profiles_update_reader_preferences" on public.profiles for update to authenticated
  using (id = (select auth.uid()) and role = 'reader')
  with check (id = (select auth.uid()) and role = 'reader');
create policy "profiles_update_creator_preferences" on public.profiles for update to authenticated
  using (id = (select auth.uid()) and role = 'creator')
  with check (id = (select auth.uid()) and role = 'creator');
create policy "profiles_update_admin_preferences" on public.profiles for update to authenticated
  using (id = (select auth.uid()) and role = 'admin')
  with check (id = (select auth.uid()) and role = 'admin');

grant select, insert, update, delete on public.work_chapters to authenticated;
grant select, insert, update, delete on public.work_pages to authenticated;

create policy "chapters_read_published_or_owned" on public.work_chapters for select to anon, authenticated
  using (
    status = 'published'
    or exists (
      select 1 from public.works w
      join public.creators c on c.id = w.creator_id
      where w.id = work_chapters.work_id and c.profile_id = (select auth.uid())
    )
    or (select public.is_platform_admin())
  );
create policy "chapters_insert_owned_work" on public.work_chapters for insert to authenticated
  with check (
    not is_demo and exists (
      select 1 from public.works w
      join public.creators c on c.id = w.creator_id
      where w.id = work_chapters.work_id and c.profile_id = (select auth.uid())
    )
  );
create policy "chapters_update_owned_work" on public.work_chapters for update to authenticated
  using (exists (
    select 1 from public.works w join public.creators c on c.id = w.creator_id
    where w.id = work_chapters.work_id and c.profile_id = (select auth.uid())
  ) or (select public.is_platform_admin()))
  with check ((not is_demo and exists (
    select 1 from public.works w join public.creators c on c.id = w.creator_id
    where w.id = work_chapters.work_id and c.profile_id = (select auth.uid())
  )) or (select public.is_platform_admin()));
create policy "chapters_delete_owned_work" on public.work_chapters for delete to authenticated
  using ((not is_demo and exists (
    select 1 from public.works w join public.creators c on c.id = w.creator_id
    where w.id = work_chapters.work_id and c.profile_id = (select auth.uid())
  )) or (select public.is_platform_admin()));

create policy "pages_insert_owned_chapter" on public.work_pages for insert to authenticated
  with check (
    not is_demo
    and storage_path like (select auth.uid())::text || '/%'
    and exists (
      select 1 from public.work_chapters ch
      join public.works w on w.id = ch.work_id
      join public.creators c on c.id = w.creator_id
      where ch.id = work_pages.chapter_id and c.profile_id = (select auth.uid())
    )
  );
create policy "pages_update_owned_chapter" on public.work_pages for update to authenticated
  using (exists (
    select 1 from public.work_chapters ch join public.works w on w.id = ch.work_id
    join public.creators c on c.id = w.creator_id
    where ch.id = work_pages.chapter_id and c.profile_id = (select auth.uid())
  ) or (select public.is_platform_admin()))
  with check ((not is_demo and storage_path like (select auth.uid())::text || '/%' and exists (
    select 1 from public.work_chapters ch join public.works w on w.id = ch.work_id
    join public.creators c on c.id = w.creator_id
    where ch.id = work_pages.chapter_id and c.profile_id = (select auth.uid())
  )) or (select public.is_platform_admin()));
create policy "pages_delete_owned_chapter" on public.work_pages for delete to authenticated
  using ((not is_demo and exists (
    select 1 from public.work_chapters ch join public.works w on w.id = ch.work_id
    join public.creators c on c.id = w.creator_id
    where ch.id = work_pages.chapter_id and c.profile_id = (select auth.uid())
  )) or (select public.is_platform_admin()));

create policy "creators_upload_own_covers" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'work-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.works w join public.creators c on c.id = w.creator_id
      where w.id::text = (storage.foldername(name))[2] and c.profile_id = (select auth.uid())
    )
  );
create policy "creators_update_own_covers" on storage.objects for update to authenticated
  using (
    bucket_id = 'work-covers' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.works w join public.creators c on c.id = w.creator_id
      where w.id::text = (storage.foldername(name))[2] and c.profile_id = (select auth.uid()))
  )
  with check (
    bucket_id = 'work-covers' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.works w join public.creators c on c.id = w.creator_id
      where w.id::text = (storage.foldername(name))[2] and c.profile_id = (select auth.uid()))
  );
create policy "creators_delete_own_covers" on storage.objects for delete to authenticated
  using (
    bucket_id = 'work-covers' and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.works w join public.creators c on c.id = w.creator_id
      where w.id::text = (storage.foldername(name))[2] and c.profile_id = (select auth.uid()))
  );

create policy "creators_read_own_private_pages" on storage.objects for select to authenticated
  using (
    bucket_id = 'work-pages'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.works w join public.creators c on c.id = w.creator_id
      where w.id::text = (storage.foldername(name))[2] and c.profile_id = (select auth.uid())
    )
  );
create policy "creators_upload_own_private_pages" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'work-pages'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.works w join public.creators c on c.id = w.creator_id
      where w.id::text = (storage.foldername(name))[2] and c.profile_id = (select auth.uid())
    )
  );
create policy "creators_update_own_private_pages" on storage.objects for update to authenticated
  using (
    bucket_id = 'work-pages'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.works w join public.creators c on c.id = w.creator_id
      where w.id::text = (storage.foldername(name))[2] and c.profile_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'work-pages'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.works w join public.creators c on c.id = w.creator_id
      where w.id::text = (storage.foldername(name))[2] and c.profile_id = (select auth.uid())
    )
  );
create policy "creators_delete_own_private_pages" on storage.objects for delete to authenticated
  using (
    bucket_id = 'work-pages'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.works w join public.creators c on c.id = w.creator_id
      where w.id::text = (storage.foldername(name))[2] and c.profile_id = (select auth.uid())
    )
  );
