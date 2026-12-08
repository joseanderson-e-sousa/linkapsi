-- Before expansion: record counts and fingerprint privately, without row contents.
begin transaction read only;
set local statement_timeout = '15s';
select count(*) as profiles, md5(coalesce(string_agg(
  (to_jsonb(p) - array['template','theme','photo_path','logo_path'])::text,
  '' order by p.id), '')) as legacy_profiles_fingerprint from public.profiles p;
select count(*) as links from public.links;
select count(*) as events from public.events;
rollback;
