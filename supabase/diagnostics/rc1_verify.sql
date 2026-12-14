-- Read-only metadata; run administratively in the authorized project.
-- Does not print tokens, professional content, or Storage objects.
select
 to_regclass('linkapsi_private.verified_assets') is not null as verified_assets_present,
 to_regprocedure('public.attest_page_asset(text,uuid,text,text)') is not null as attestation_rpc_present,
 to_regrole('linkapsi_asset_writer') is not null as writer_role_present,
 to_regprocedure('linkapsi_private.valid_theme(jsonb)') is not null as appearance_contract_present,
 exists(select 1 from pg_trigger where tgrelid='public.profiles'::regclass and tgname='profiles_theme_contract' and tgenabled='O') as theme_guard_present,
 exists(select 1 from storage.buckets where id='page-assets' and not public) as bucket_private,
 not has_table_privilege('anon','public.profiles','select') as anonymous_drafts_denied,
 not has_function_privilege('authenticated','linkapsi_private.publish_page_base(uuid)','execute') as publication_bypass_denied;

-- Review all policies, not just expected names: extra permissive policies matter.
select policyname, permissive, roles, cmd, qual, with_check
from pg_policies where schemaname='storage' and tablename='objects'
order by policyname;

select rolname, rolcanlogin, rolsuper, rolbypassrls, rolinherit
from pg_roles where rolname='linkapsi_asset_writer';

select grantee, privilege_type from information_schema.role_table_grants
where grantee='linkapsi_asset_writer' and table_schema='storage' and table_name='objects';
