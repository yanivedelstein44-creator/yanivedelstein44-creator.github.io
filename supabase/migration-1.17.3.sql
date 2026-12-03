-- 1.17.3 – מדפסת הבית: שחור-לבן לכל הדפסה (התחנה הופכת את הדפים לאפור).
alter table public.print_jobs add column if not exists mono boolean not null default false;
