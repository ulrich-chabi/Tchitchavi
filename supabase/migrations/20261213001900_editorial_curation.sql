alter table public.works add column is_homepage_featured boolean not null default false;

create or replace function public.guard_work_editorial_featured()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_auto_unfeature boolean := false;
begin
  if tg_op = 'UPDATE' then
    if (old.status = 'published' and new.status <> 'published') or (old.is_homepage_featured and new.is_demo) then
      new.is_homepage_featured := false;
      v_auto_unfeature := true;
    end if;
    if new.is_homepage_featured is distinct from old.is_homepage_featured and not v_auto_unfeature and not public.is_platform_admin() then
      raise exception 'admin_required_for_editorial_selection';
    end if;
  elsif new.is_homepage_featured and not public.is_platform_admin() then
    raise exception 'admin_required_for_editorial_selection';
  end if;
  if new.is_homepage_featured and (new.status <> 'published' or new.is_demo) then
    raise exception 'only_published_real_works_can_be_featured';
  end if;
  return new;
end $$;
revoke all on function public.guard_work_editorial_featured() from public, anon, authenticated;
create trigger guard_work_editorial_featured_before_change
  before insert or update of is_homepage_featured, status, is_demo on public.works
  for each row execute function public.guard_work_editorial_featured();

create table public.creator_curation_requests (
  id uuid primary key default extensions.gen_random_uuid(),
  creator_id uuid not null references public.creators(id) on delete cascade,
  work_id uuid not null references public.works(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text not null default '' check (length(admin_note) <= 1000),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  check ((status = 'pending' and reviewed_by is null and reviewed_at is null) or status <> 'pending')
);
create unique index creator_curation_one_pending_per_work on public.creator_curation_requests(work_id) where status = 'pending';
create index creator_curation_queue_idx on public.creator_curation_requests(status, created_at) where status = 'pending';
alter table public.creator_curation_requests enable row level security;
revoke all on public.creator_curation_requests from anon, authenticated;
grant select, insert on public.creator_curation_requests to authenticated;
create policy "creator_curation_read_owner_or_admin" on public.creator_curation_requests for select to authenticated
  using (requester_id = (select auth.uid()) or (select public.is_platform_admin()));
create policy "creator_curation_insert_own_published_work" on public.creator_curation_requests for insert to authenticated
  with check (
    requester_id = (select auth.uid()) and status = 'pending' and not is_demo
    and admin_note = '' and reviewed_by is null and reviewed_at is null
    and exists (select 1 from public.creators c where c.id = creator_curation_requests.creator_id and c.profile_id = (select auth.uid()) and not c.is_demo)
    and exists (select 1 from public.works w where w.id = creator_curation_requests.work_id and w.creator_id = creator_curation_requests.creator_id and w.status = 'published' and not w.is_demo and not w.is_homepage_featured)
  );

create or replace function public.review_creator_curation_request(p_request_id uuid, p_status text, p_admin_note text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_request public.creator_curation_requests%rowtype;
begin
  if not public.is_platform_admin() then raise exception 'admin_required'; end if;
  if p_request_id is null or p_status is null or p_status not in ('approved', 'rejected') or length(coalesce(p_admin_note,'')) > 1000 then
    raise exception 'invalid_curation_decision';
  end if;
  select * into v_request from public.creator_curation_requests where id = p_request_id for update;
  if not found or v_request.status <> 'pending' or v_request.is_demo then raise exception 'curation_request_unavailable'; end if;
  if p_status = 'approved' then
    update public.works set is_homepage_featured = true
     where id = v_request.work_id and creator_id = v_request.creator_id and status = 'published' and not is_demo;
    if not found then raise exception 'curation_work_unavailable'; end if;
  end if;
  update public.creator_curation_requests set status = p_status, admin_note = trim(coalesce(p_admin_note,'')),
    reviewed_by = (select auth.uid()), reviewed_at = clock_timestamp() where id = v_request.id;
end $$;
revoke all on function public.review_creator_curation_request(uuid, text, text) from public, anon, authenticated;
grant execute on function public.review_creator_curation_request(uuid, text, text) to authenticated;

create or replace function public.set_homepage_featured(p_work_id uuid, p_featured boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'admin_required'; end if;
  if p_work_id is null or p_featured is null then raise exception 'invalid_featured_selection'; end if;
  update public.works set is_homepage_featured = p_featured
   where id = p_work_id and not is_demo and (not p_featured or status = 'published');
  if not found then raise exception 'curation_work_unavailable'; end if;
end $$;
revoke all on function public.set_homepage_featured(uuid, boolean) from public, anon, authenticated;
grant execute on function public.set_homepage_featured(uuid, boolean) to authenticated;
