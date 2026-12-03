-- 1.17.8: moving to a new device ("yes, I am X") carries ALL of that person's data and settings

-- settings saved from a phone that has not applied a forced restore yet never wipe the restored settings
create or replace function public.save_prefs(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_old jsonb;
begin
  if auth.uid() is null or jsonb_typeof(p) <> 'object' then return; end if;
  select data into v_old from user_prefs where user_id = auth.uid();
  if v_old ? '_force' and coalesce(p->>'_ack', '') <> v_old->>'_force' then
    update user_prefs set data = (p - '_ack') || v_old, updated_at = now() where user_id = auth.uid();
    return;
  end if;
  insert into user_prefs(user_id, data, updated_at) values (auth.uid(), p - '_ack', now())
  on conflict (user_id) do update set data = excluded.data, updated_at = now();
end $$;

-- every column that points at a person, moved from the old account to the new one
create or replace function public.move_member_refs(p_from uuid, p_to uuid, p_hh uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update events set owner_id = p_to where owner_id = p_from and household_id = p_hh;
  update events set created_by = p_to where created_by = p_from and household_id = p_hh;
  update events set updated_by = p_to where updated_by = p_from and household_id = p_hh;
  update tasks set owner_id = p_to where owner_id = p_from and household_id = p_hh;
  update tasks set created_by = p_to where created_by = p_from and household_id = p_hh;
  update activity set actor_id = p_to where actor_id = p_from and household_id = p_hh;
  update activity set owner_id = p_to where owner_id = p_from and household_id = p_hh;
  update households set created_by = p_to where created_by = p_from and id = p_hh;
  update shop_items set bought_by = p_to where bought_by = p_from;
  update shop_items set added_by = p_to where added_by = p_from;
  update shop_items set updated_by = p_to where updated_by = p_from;
  update care_log set "by" = p_to where "by" = p_from;
  update chores set rot_last = p_to where rot_last = p_from;
  update chores set done_by = p_to where done_by = p_from;
  update chores set created_by = p_to where created_by = p_from;
  update scan_log set user_id = p_to where user_id = p_from;
  update digest_log set user_id = p_to where user_id = p_from;
  update print_jobs set created_by = p_to where created_by = p_from;
  update print_pairs set created_by = p_to where created_by = p_from;
  update print_stations set created_by = p_to where created_by = p_from;
  -- settings: the old phone's settings win, and the new phone replaces its own with them once
  insert into user_prefs(user_id, data, updated_at)
    select p_to, data || jsonb_build_object('_force', extract(epoch from clock_timestamp())::bigint::text), now() from user_prefs where user_id = p_from
  on conflict (user_id) do update set data = user_prefs.data || excluded.data, updated_at = now();
end $$;
revoke execute on function public.move_member_refs(uuid, uuid, uuid) from public, anon, authenticated;

create or replace function public.join_household(p_code text, p_display_name text, p_gender text, p_color text, p_replace uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_hh uuid; v_old uuid; v_color text := p_color;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  select id into v_hh from households where invite_code = upper(trim(p_code));
  if v_hh is null then raise exception 'קוד ההזמנה לא נמצא'; end if;
  select household_id into v_old from members where user_id = v_uid;
  if v_old = v_hh then return v_hh; end if;
  perform set_config('app.silent', 'on', true);
  if v_old is not null then
    delete from push_subs where user_id = v_uid;
    delete from members where user_id = v_uid;
    if not exists (select 1 from members where household_id = v_old) then delete from households where id = v_old; end if;
  end if;
  if (select count(*) from members where household_id = v_hh) >= 8 then raise exception 'ביומן הזה כבר יש 8 משתתפים'; end if;
  if p_replace is not null then
    select color into v_color from members where user_id = p_replace and household_id = v_hh;
    if v_color is null then v_color := p_color; end if;
  end if;
  insert into members(user_id, household_id, display_name, gender, color)
    values (v_uid, v_hh, left(trim(p_display_name), 40), case when p_gender = 'f' then 'f' else 'm' end, coalesce(v_color, '#d9607e'));
  if p_replace is not null and exists (select 1 from members where user_id = p_replace and household_id = v_hh) then
    perform move_member_refs(p_replace, v_uid, v_hh);
    update members m set notify_changes = o.notify_changes, notify_reminders = o.notify_reminders, notify_daily = o.notify_daily,
      notify_weekly = o.notify_weekly, daily_hour = o.daily_hour, joined_at = o.joined_at
      from members o where o.user_id = p_replace and m.user_id = v_uid;
    delete from push_subs where user_id = p_replace;
    delete from members where user_id = p_replace;
  end if;
  return v_hh;
end $$;
