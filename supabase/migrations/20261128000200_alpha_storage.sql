begin;
-- Fail on unexpected bucket collision instead of changing someone else's bucket.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('page-assets', 'page-assets', false, 5242880, array['image/jpeg','image/png','image/webp']);

create policy page_assets_owner_read on storage.objects for select to authenticated
using (bucket_id = 'page-assets' and split_part(name,'/',1) = (select auth.uid())::text);
create policy page_assets_owner_insert on storage.objects for insert to authenticated
with check (bucket_id = 'page-assets'
  and split_part(name,'/',1) = (select auth.uid())::text
  and name ~ '^[0-9a-f-]{36}/(photo|logo)/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$');
-- Public asset reads are enabled only during the publication cutover.
-- No UPDATE / DELETE: immutable objects protect snapshots and avoid publication races.
-- Storage API enforces MIME and size; server must decode and normalize images too.
commit;
