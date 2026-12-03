-- 1.17.6 – גיבוי ההגדרות שנשמרות רק בטלפון (פאנל, תצוגה, שפה, ערכת נושא, מדפסת...) לחשבון של כל אחד,
-- כדי שהתקנה חדשה (האפליקציה המלאה) תשחזר אותן. כל משתמש רואה רק את שלו.
create table if not exists public.user_prefs (
  user_id uuid primary key,
  data jsonb not null default '{}'::jsonb check (pg_column_size(data) < 200000),
  updated_at timestamptz not null default now()
);
alter table public.user_prefs enable row level security;
drop policy if exists up_own on public.user_prefs;
create policy up_own on public.user_prefs for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete on public.user_prefs from anon, authenticated;
grant select on public.user_prefs to authenticated;

create or replace function public.save_prefs(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or jsonb_typeof(p) <> 'object' then return; end if;
  insert into user_prefs(user_id, data, updated_at) values (auth.uid(), p, now())
  on conflict (user_id) do update set data = excluded.data, updated_at = now();
end $$;
create or replace function public.get_prefs() returns jsonb
language sql security definer set search_path = public stable as $$
  select coalesce((select data from user_prefs where user_id = auth.uid()), '{}'::jsonb);
$$;
revoke all on function public.save_prefs(jsonb) from public, anon;
revoke all on function public.get_prefs() from public, anon;
grant execute on function public.save_prefs(jsonb) to authenticated;
grant execute on function public.get_prefs() to authenticated;
