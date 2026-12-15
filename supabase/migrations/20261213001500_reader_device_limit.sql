-- Trois navigateurs/appareils autorisés par compte pour les lectures payantes.
alter table public.authorized_devices
  add constraint authorized_devices_hash_format_check check (device_fingerprint_hash ~ '^[a-f0-9]{64}$');

grant delete on public.authorized_devices to authenticated;
create policy "authorized_devices_delete_own" on public.authorized_devices for delete to authenticated
  using (user_id = (select auth.uid()) and not is_demo);

create or replace function public.register_authorized_reader_device(
  p_user_id uuid,
  p_device_fingerprint_hash text,
  p_label text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_device_id uuid;
  v_count integer;
  v_limit constant integer := 3;
begin
  if p_user_id is null or p_device_fingerprint_hash !~ '^[a-f0-9]{64}$'
    or length(coalesce(p_label, '')) > 60 then
    raise exception 'invalid_device_registration';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':reader-devices', 0));

  select id into v_device_id from public.authorized_devices
    where user_id = p_user_id and device_fingerprint_hash = p_device_fingerprint_hash and not is_demo
    for update;
  if found then
    update public.authorized_devices set last_seen_at = clock_timestamp(), label = p_label where id = v_device_id;
    select count(*) into v_count from public.authorized_devices where user_id = p_user_id and not is_demo;
    return jsonb_build_object('allowed', true, 'device_id', v_device_id, 'device_count', v_count, 'device_limit', v_limit, 'already_registered', true);
  end if;

  select count(*) into v_count from public.authorized_devices where user_id = p_user_id and not is_demo;
  if v_count >= v_limit then
    return jsonb_build_object('allowed', false, 'device_count', v_count, 'device_limit', v_limit);
  end if;

  insert into public.authorized_devices (user_id, device_fingerprint_hash, label, is_demo)
    values (p_user_id, p_device_fingerprint_hash, p_label, false) returning id into v_device_id;
  return jsonb_build_object('allowed', true, 'device_id', v_device_id, 'device_count', v_count + 1, 'device_limit', v_limit, 'already_registered', false);
end;
$$;

revoke all on function public.register_authorized_reader_device(uuid, text, text) from public, anon, authenticated;
grant execute on function public.register_authorized_reader_device(uuid, text, text) to service_role;
