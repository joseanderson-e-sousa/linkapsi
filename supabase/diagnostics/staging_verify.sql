-- Read-only checks. Run in SQL Editor after expansion and again after cutover.
-- Save results in private deployment evidence; no profile contents returned.
begin transaction read only;
set local statement_timeout = '15s';
select count(*) as profiles, md5(coalesce(string_agg(
  (to_jsonb(p) - array['template','theme','photo_path','logo_path'])::text,
  '' order by p.id), '')) as legacy_profiles_fingerprint from public.profiles p;
select count(*) as links from public.links;
select count(*) as events from public.events;
select count(*) as published_pages from public.published_pages;
select count(*) as legacy_public_without_snapshot
from public.profiles p left join public.published_pages pp on pp.profile_id=p.id
where p.is_published and pp.profile_id is null;
select count(*) as cross_owner_slug_collisions
from public.profiles p join public.published_pages pp on pp.slug=p.slug and pp.profile_id<>p.id;
select count(*) as invalid_snapshots from public.published_pages
where snapshot->>'version' is distinct from '1'
  or snapshot ? 'user_id' or snapshot->'content' ?| array['user_id','email','is_published'];
select id, public, file_size_limit, allowed_mime_types from storage.buckets where id='page-assets';
select tablename, policyname, roles, cmd from pg_policies
where schemaname in ('public','storage') order by schemaname,tablename,policyname;
select has_table_privilege('anon','public.profiles','select') as anon_drafts_select,
       has_table_privilege('anon','public.published_pages','select') as anon_snapshots_select;
rollback;
