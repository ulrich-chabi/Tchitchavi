-- Notifications internes aux lecteurs qui suivent le créateur d’un chapitre publié.
create table public.reader_notifications (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  work_id uuid not null references public.works(id) on delete cascade,
  chapter_id uuid not null references public.work_chapters(id) on delete cascade,
  work_title text not null,
  chapter_title text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, chapter_id)
);
create index reader_notifications_user_created_idx on public.reader_notifications (user_id, created_at desc);
alter table public.reader_notifications enable row level security;
revoke all on public.reader_notifications from anon, authenticated;
grant select on public.reader_notifications to authenticated;
grant update (read_at) on public.reader_notifications to authenticated;
create policy "reader_notifications_read_own" on public.reader_notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "reader_notifications_mark_own_read" on public.reader_notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.notify_followers_of_new_chapter(p_work_id uuid, p_chapter_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_work public.works%rowtype;
  v_chapter public.work_chapters%rowtype;
  v_creator_profile_id uuid;
begin
  select * into v_work from public.works w where w.id = p_work_id and w.status = 'published' and not w.is_demo;
  if not found then return; end if;
  select * into v_chapter from public.work_chapters ch where ch.id = p_chapter_id
    and ch.work_id = p_work_id and ch.status = 'published' and not ch.is_demo;
  if not found then return; end if;
  select c.profile_id into v_creator_profile_id from public.creators c where c.id = v_work.creator_id;
  if not found then return; end if;

  insert into public.reader_notifications (user_id, work_id, chapter_id, work_title, chapter_title)
  select f.user_id, v_work.id, v_chapter.id, v_work.title, v_chapter.title
  from public.creator_follows f
  where f.creator_id = v_work.creator_id and not f.is_demo
    and f.user_id <> v_creator_profile_id
  on conflict (user_id, chapter_id) do nothing;
end;
$$;
revoke all on function public.notify_followers_of_new_chapter(uuid, uuid) from public, anon, authenticated;

create or replace function public.notify_on_chapter_published()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status is distinct from 'published' and new.status = 'published' then
    perform public.notify_followers_of_new_chapter(new.work_id, new.id);
  end if;
  return new;
end;
$$;
create trigger notify_followers_after_chapter_publication
  after update of status on public.work_chapters for each row execute function public.notify_on_chapter_published();
revoke all on function public.notify_on_chapter_published() from public, anon, authenticated;

create or replace function public.notify_on_work_publication()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chapter record;
begin
  if old.status is distinct from 'published' and new.status = 'published' then
    for v_chapter in select ch.id from public.work_chapters ch where ch.work_id = new.id and ch.status = 'published' loop
      perform public.notify_followers_of_new_chapter(new.id, v_chapter.id);
    end loop;
  end if;
  return new;
end;
$$;
create trigger notify_followers_after_work_publication
  after update of status on public.works for each row execute function public.notify_on_work_publication();
revoke all on function public.notify_on_work_publication() from public, anon, authenticated;
