create table public.admin_profile_role_events (
  id uuid primary key default extensions.gen_random_uuid(),
  -- Keep the audit trail even if an account is later deleted.
  profile_id uuid not null,
  actor_id uuid,
  old_role text not null check (old_role in ('reader', 'creator', 'admin')),
  new_role text not null check (new_role in ('reader', 'creator')),
  reason text not null check (length(reason) between 4 and 500),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.admin_profile_role_events enable row level security;
revoke all on public.admin_profile_role_events from anon, authenticated;
grant select on public.admin_profile_role_events to authenticated;
create policy "admin_profile_role_events_admin_read" on public.admin_profile_role_events for select to authenticated
  using ((select public.is_platform_admin()));

create or replace function public.admin_set_profile_role(p_profile_id uuid, p_new_role text, p_reason text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_profile public.profiles%rowtype;
  v_clean_reason text := trim(coalesce(p_reason,''));
begin
  if not public.is_platform_admin() then raise exception 'admin_required'; end if;
  if p_profile_id is null or p_new_role is null or p_new_role not in ('reader', 'creator')
     or length(v_clean_reason) < 4 or length(v_clean_reason) > 500 then raise exception 'invalid_profile_role_change'; end if;
  if p_profile_id = (select auth.uid()) then raise exception 'cannot_change_own_role'; end if;
  select * into v_profile from public.profiles where id = p_profile_id for update;
  if not found then raise exception 'profile_unavailable'; end if;
  if v_profile.role = 'admin' then raise exception 'admin_roles_require_external_review'; end if;
  if v_profile.role = p_new_role then raise exception 'role_unchanged'; end if;
  update public.profiles set role = p_new_role, updated_at = clock_timestamp() where id = v_profile.id;
  insert into public.admin_profile_role_events (profile_id, actor_id, old_role, new_role, reason, is_demo)
    values (v_profile.id, (select auth.uid()), v_profile.role, p_new_role, v_clean_reason, v_profile.is_demo);
  return jsonb_build_object('profile_id', v_profile.id, 'old_role', v_profile.role, 'new_role', p_new_role, 'is_demo', v_profile.is_demo);
end $$;
revoke all on function public.admin_set_profile_role(uuid, text, text) from public, anon, authenticated;
grant execute on function public.admin_set_profile_role(uuid, text, text) to authenticated;
