-- 1.17.5 – מדפסת הבית: דו-צדדי ידני, טווח עמודים, התראה כשההדפסה יצאה / נכשלה / צריך להפוך דפים.
alter table public.print_jobs drop constraint if exists print_jobs_status_check;
alter table public.print_jobs add constraint print_jobs_status_check check (status in ('queued','printing','flip','done','error','cancelled'));
alter table public.print_jobs add column if not exists duplex boolean not null default false;   -- manual two-sided: odd pages, turn over, even pages
alter table public.print_jobs add column if not exists stage smallint not null default 0;       -- 0 first pass, 1 waiting for the turn, 2 second pass
alter table public.print_jobs add column if not exists pages text;                              -- page range, e.g. "1-3, 5"
do $$ begin
  begin alter table public.print_jobs add constraint print_jobs_pages_chk check (pages is null or (char_length(pages) <= 40 and pages ~ '^[0-9 ,-]+$')); exception when duplicate_object then null; end;
end $$;

create or replace function public.print_jobs_notify() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_url text; v_secret text;
begin
  if new.status is not distinct from old.status or new.status not in ('done','error','flip') or new.created_by is null then return null; end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'push_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'hook_secret';
  if v_url is null or v_secret is null then return null; end if;
  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('type', 'print', 'job', jsonb_build_object('id', new.id, 'title', new.title, 'status', new.status, 'error', new.error, 'created_by', new.created_by)),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', v_secret),
    timeout_milliseconds := 15000);
  return null;
end $$;
drop trigger if exists trg_print_jobs_notify on public.print_jobs;
create trigger trg_print_jobs_notify after update of status on public.print_jobs for each row execute function public.print_jobs_notify();
