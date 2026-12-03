-- 1.17.1 – מדפסת הבית: הדפסת קובץ מהטלפון (PDF או תמונה).
-- The phone uploads the file to a private bucket under <household>/<uuid>.<ext>; the job points to it.
-- Only the household's members and its print station can read it. The station deletes it after printing, the phone on cancel.

alter table public.print_jobs add column if not exists file_path text;
alter table public.print_jobs add column if not exists file_type text;
alter table public.print_jobs add column if not exists copies smallint not null default 1;
do $$ begin
  begin alter table public.print_jobs add constraint print_jobs_file_type_chk check (file_type is null or file_type in ('pdf','image')); exception when duplicate_object then null; end;
  begin alter table public.print_jobs add constraint print_jobs_copies_chk check (copies between 1 and 5); exception when duplicate_object then null; end;
  begin alter table public.print_jobs add constraint print_jobs_file_path_chk check (file_path is null or (char_length(file_path) <= 120 and split_part(file_path, '/', 1) = household_id::text)); exception when duplicate_object then null; end;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('print-files', 'print-files', false, 15728640, array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists pf_member_select on storage.objects;
drop policy if exists pf_member_insert on storage.objects;
drop policy if exists pf_member_delete on storage.objects;
drop policy if exists pf_station_select on storage.objects;
drop policy if exists pf_station_delete on storage.objects;
create policy pf_member_select on storage.objects for select to authenticated
  using (bucket_id = 'print-files' and (storage.foldername(name))[1] = public.my_household()::text);
create policy pf_member_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'print-files' and (storage.foldername(name))[1] = public.my_household()::text);
create policy pf_member_delete on storage.objects for delete to authenticated
  using (bucket_id = 'print-files' and (storage.foldername(name))[1] = public.my_household()::text);
create policy pf_station_select on storage.objects for select to authenticated
  using (bucket_id = 'print-files' and (storage.foldername(name))[1] = public.station_household()::text);
create policy pf_station_delete on storage.objects for delete to authenticated
  using (bucket_id = 'print-files' and (storage.foldername(name))[1] = public.station_household()::text);
