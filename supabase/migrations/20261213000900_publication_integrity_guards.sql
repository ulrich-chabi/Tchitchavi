-- L’état publié et la présence de pages sont validés à la base, y compris hors interface.

drop policy "chapters_read_published_or_owned" on public.work_chapters;
create policy "chapters_read_published_or_owned" on public.work_chapters for select to anon, authenticated
  using (
    (status = 'published' and exists (
      select 1 from public.works w where w.id = work_chapters.work_id and w.status = 'published'
    ))
    or exists (
      select 1 from public.works w
      join public.creators c on c.id = w.creator_id
      where w.id = work_chapters.work_id and c.profile_id = (select auth.uid())
    )
    or (select public.is_platform_admin())
  );

drop policy "chapters_update_owned_work" on public.work_chapters;
create policy "chapters_update_owned_work" on public.work_chapters for update to authenticated
  using ((status = 'draft' and exists (
    select 1 from public.works w join public.creators c on c.id = w.creator_id
    where w.id = work_chapters.work_id and c.profile_id = (select auth.uid()) and not w.is_demo
  )) or (select public.is_platform_admin()))
  with check ((not is_demo and exists (
    select 1 from public.works w join public.creators c on c.id = w.creator_id
    where w.id = work_chapters.work_id and c.profile_id = (select auth.uid()) and not w.is_demo
  )) or (select public.is_platform_admin()));

drop policy "pages_insert_owned_chapter" on public.work_pages;
create policy "pages_insert_owned_chapter" on public.work_pages for insert to authenticated
  with check (
    not is_demo and storage_path like (select auth.uid())::text || '/%'
    and exists (
      select 1 from public.work_chapters ch
      join public.works w on w.id = ch.work_id
      join public.creators c on c.id = w.creator_id
      where ch.id = work_pages.chapter_id and ch.status = 'draft'
        and w.status in ('draft', 'archived', 'published') and c.profile_id = (select auth.uid())
    )
  );

drop policy "pages_update_owned_chapter" on public.work_pages;
create policy "pages_update_owned_chapter" on public.work_pages for update to authenticated
  using (exists (
    select 1 from public.work_chapters ch join public.works w on w.id = ch.work_id
    join public.creators c on c.id = w.creator_id
    where ch.id = work_pages.chapter_id and ch.status = 'draft'
      and w.status in ('draft', 'archived', 'published') and c.profile_id = (select auth.uid()) and not w.is_demo
  ) or (select public.is_platform_admin()))
  with check ((not is_demo and storage_path like (select auth.uid())::text || '/%' and exists (
    select 1 from public.work_chapters ch join public.works w on w.id = ch.work_id
    join public.creators c on c.id = w.creator_id
    where ch.id = work_pages.chapter_id and ch.status = 'draft'
      and w.status in ('draft', 'archived', 'published') and c.profile_id = (select auth.uid()) and not w.is_demo
  )) or (select public.is_platform_admin()));

create or replace function public.guard_chapter_publication()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_needs_validation boolean := true;
begin
  if tg_op = 'UPDATE' then
    v_needs_validation := old.status is distinct from 'published';
  end if;
  if new.status = 'published' and v_needs_validation then
    if not exists (
      select 1 from public.work_pages p where p.chapter_id = new.id
    ) then
      raise exception 'published_chapter_requires_pages';
    end if;
  end if;

  if tg_op = 'UPDATE' and old.status = 'published' and new.status <> 'published'
    and exists (select 1 from public.works w where w.id = old.work_id and w.status = 'published')
    and not exists (
      select 1 from public.work_chapters ch
      where ch.work_id = old.work_id and ch.id <> old.id and ch.status = 'published'
    ) then
    raise exception 'published_work_requires_published_chapter';
  end if;

  return new;
end;
$$;

create trigger guard_chapter_publication_before_write
  before insert or update on public.work_chapters
  for each row execute function public.guard_chapter_publication();

create or replace function public.guard_work_publication()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_needs_validation boolean := true;
begin
  if tg_op = 'UPDATE' then
    v_needs_validation := old.status is distinct from 'published';
  end if;
  if new.status = 'published' and v_needs_validation then
    if not exists (
      select 1 from public.work_chapters ch
      join public.work_pages p on p.chapter_id = ch.id
      where ch.work_id = new.id and ch.status = 'published'
    ) then
      raise exception 'published_work_requires_published_pages';
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_work_publication_before_write
  before insert or update on public.works
  for each row execute function public.guard_work_publication();

create or replace function public.guard_published_page_deletion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.work_chapters ch
    where ch.id = old.chapter_id and ch.status = 'published'
  ) then
    raise exception 'cannot_remove_pages_from_published_work';
  end if;
  return old;
end;
$$;

create trigger guard_published_page_deletion_before_delete
  before delete on public.work_pages
  for each row execute function public.guard_published_page_deletion();

drop policy "creators_upload_own_private_pages" on storage.objects;
create policy "creators_upload_own_private_pages" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'work-pages'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.works w
      join public.creators c on c.id = w.creator_id
      join public.work_chapters ch on ch.work_id = w.id
      where w.id::text = (storage.foldername(name))[2]
        and ch.id::text = (storage.foldername(name))[3]
        and c.profile_id = (select auth.uid())
        and w.status in ('draft', 'archived', 'published') and ch.status = 'draft'
    )
  );

drop policy "creators_update_own_private_pages" on storage.objects;
create policy "creators_update_own_private_pages" on storage.objects for update to authenticated
  using (
    bucket_id = 'work-pages'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.works w
      join public.creators c on c.id = w.creator_id
      join public.work_chapters ch on ch.work_id = w.id
      where w.id::text = (storage.foldername(name))[2]
        and ch.id::text = (storage.foldername(name))[3]
        and c.profile_id = (select auth.uid())
        and w.status in ('draft', 'archived', 'published') and ch.status = 'draft'
    )
  )
  with check (
    bucket_id = 'work-pages'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.works w
      join public.creators c on c.id = w.creator_id
      join public.work_chapters ch on ch.work_id = w.id
      where w.id::text = (storage.foldername(name))[2]
        and ch.id::text = (storage.foldername(name))[3]
        and c.profile_id = (select auth.uid())
        and w.status in ('draft', 'archived', 'published') and ch.status = 'draft'
    )
  );

drop policy "creators_delete_own_private_pages" on storage.objects;
create policy "creators_delete_own_private_pages" on storage.objects for delete to authenticated
  using (
    bucket_id = 'work-pages'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.works w
      join public.creators c on c.id = w.creator_id
      join public.work_chapters ch on ch.work_id = w.id
      where w.id::text = (storage.foldername(name))[2]
        and ch.id::text = (storage.foldername(name))[3]
        and c.profile_id = (select auth.uid())
        and w.status in ('draft', 'archived', 'published') and ch.status = 'draft'
    )
  );
