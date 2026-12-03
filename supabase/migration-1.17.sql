-- 1.17 – הדפסה בבית: תחנת הדפסה בדפדפן של המחשב בבית, ותור הדפסות מהטלפון. Safe to run more than once.
-- The station is a browser on the home computer with its own (anonymous) sign-in. It is NOT a member of the household:
-- it can only read and update the household's print jobs, nothing else.

create table if not exists public.print_stations (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null unique,                                          -- the station browser's own sign-in
  name text not null default 'מחשב בבית' check (char_length(name) between 1 and 40),
  kiosk boolean not null default false,                                  -- silent printing (Chrome --kiosk-printing)
  last_seen timestamptz not null default now(),
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists print_stations_hh_idx on public.print_stations(household_id);

-- one-time links from a phone to a computer (24 hours)
create table if not exists public.print_pairs (
  token text primary key,
  household_id uuid not null references public.households(id) on delete cascade,
  created_by uuid default auth.uid(),
  expires_at timestamptz not null default now() + interval '1 day'
);

create table if not exists public.print_jobs (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  station_id uuid references public.print_stations(id) on delete set null,
  title text not null check (char_length(title) between 1 and 80),
  html text check (html is null or char_length(html) <= 1500000),        -- cleared after printing
  status text not null default 'queued' check (status in ('queued','printing','done','error','cancelled')),
  error text check (error is null or char_length(error) <= 200),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  done_at timestamptz
);
create index if not exists print_jobs_hh_idx on public.print_jobs(household_id, created_at desc);

create or replace function public.station_household() returns uuid
language sql stable security definer set search_path = public as $$
  select household_id from public.print_stations where user_id = auth.uid()
$$;

alter table public.print_stations enable row level security;
alter table public.print_pairs enable row level security;   -- no policies: only through the functions below
alter table public.print_jobs enable row level security;

drop policy if exists pst_member_select on public.print_stations;
create policy pst_member_select on public.print_stations for select to authenticated using (household_id = public.my_household() or user_id = auth.uid());
drop policy if exists pst_member_update on public.print_stations;
create policy pst_member_update on public.print_stations for update to authenticated using (household_id = public.my_household()) with check (household_id = public.my_household());
drop policy if exists pst_member_delete on public.print_stations;
create policy pst_member_delete on public.print_stations for delete to authenticated using (household_id = public.my_household() or user_id = auth.uid());

drop policy if exists pj_member_all on public.print_jobs;
create policy pj_member_all on public.print_jobs for all to authenticated using (household_id = public.my_household()) with check (household_id = public.my_household());
drop policy if exists pj_station_select on public.print_jobs;
create policy pj_station_select on public.print_jobs for select to authenticated using (household_id = public.station_household());
drop policy if exists pj_station_update on public.print_jobs;
create policy pj_station_update on public.print_jobs for update to authenticated using (household_id = public.station_household()) with check (household_id = public.station_household());

-- phone: a one-time link for connecting a computer
create or replace function public.create_print_pair() returns text
language plpgsql security definer set search_path = public as $$
declare hh uuid := public.my_household(); t text;
begin
  if hh is null then raise exception 'not a member'; end if;
  delete from public.print_pairs where expires_at < now();
  t := replace(gen_random_uuid()::text, '-', '');
  insert into public.print_pairs(token, household_id, created_by) values (t, hh, auth.uid());
  return t;
end $$;

-- computer: use the link (once) and become the household's print station
create or replace function public.claim_print_station(p_token text, p_name text default null, p_kiosk boolean default false) returns json
language plpgsql security definer set search_path = public as $$
declare pr public.print_pairs; st public.print_stations; nm text;
begin
  if auth.uid() is null then raise exception 'no session'; end if;
  select * into pr from public.print_pairs where token = p_token and expires_at > now();
  if pr.token is null then
    select * into st from public.print_stations where user_id = auth.uid();
    if st.id is null then raise exception 'pair_expired'; end if;
  else
    delete from public.print_stations where user_id = auth.uid();
    insert into public.print_stations(household_id, user_id, name, kiosk, created_by)
      values (pr.household_id, auth.uid(), coalesce(nullif(trim(p_name), ''), 'מחשב בבית'), coalesce(p_kiosk, false), pr.created_by)
      returning * into st;
    delete from public.print_pairs where token = p_token;
  end if;
  select name into nm from public.households where id = st.household_id;
  return json_build_object('id', st.id, 'household_id', st.household_id, 'name', st.name, 'household', nm);
end $$;

-- computer: "I'm alive" every minute (null = this computer was disconnected from the phone)
create or replace function public.station_ping(p_kiosk boolean default null) returns json
language plpgsql security definer set search_path = public as $$
declare st public.print_stations; nm text;
begin
  update public.print_stations set last_seen = now(), kiosk = coalesce(p_kiosk, kiosk) where user_id = auth.uid() returning * into st;
  if st.id is null then return null; end if;
  select name into nm from public.households where id = st.household_id;
  return json_build_object('id', st.id, 'household_id', st.household_id, 'name', st.name, 'household', nm);
end $$;

-- old jobs go away by themselves (14 days)
create or replace function public.print_jobs_gc() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.print_jobs where household_id = new.household_id and created_at < now() - interval '14 days';
  update public.print_jobs set html = null where household_id = new.household_id and html is not null and status in ('done','cancelled','error') and created_at < now() - interval '1 day';
  return new;
end $$;
drop trigger if exists print_jobs_gc on public.print_jobs;
create trigger print_jobs_gc after insert on public.print_jobs for each row execute function public.print_jobs_gc();

revoke all on function public.create_print_pair() from public, anon;
revoke all on function public.claim_print_station(text, text, boolean) from public, anon;
revoke all on function public.station_ping(boolean) from public, anon;
grant execute on function public.create_print_pair() to authenticated;
grant execute on function public.claim_print_station(text, text, boolean) to authenticated;
grant execute on function public.station_ping(boolean) to authenticated;
grant execute on function public.station_household() to authenticated;
grant select, insert, update, delete on public.print_jobs to authenticated;
grant select, update, delete on public.print_stations to authenticated;

do $$ begin
  begin alter publication supabase_realtime add table public.print_jobs; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.print_stations; exception when duplicate_object then null; end;
end $$;

-- 1.17 – חיות: מה שקורה כל יום (טיול, האכלה, מים…) כבוי עד שבוחרים אותו.
-- Daily care tasks that older versions turned on by themselves are turned off once (anything changed after 3.12.26 is left alone).
update public.chores c set active = false
from public.pets p
where c.pet_id = p.id and p.kind <> 'plant' and c.key is not null and c.every is not null and c.every <= 2
  and c.active and c.created_at < '2026-12-02 23:30:00+00' and c.updated_at < '2026-12-03 00:00:00+00';
